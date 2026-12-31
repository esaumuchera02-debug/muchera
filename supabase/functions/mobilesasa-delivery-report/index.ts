import { createClient } from "npm:@supabase/supabase-js@2";

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const encoder = new TextEncoder();
const MAX_BODY_BYTES = 64 * 1024;
const REPLAY_WINDOW_SECONDS = 300;
const VALID_STATUSES = new Set(["Delivered", "Failed", "Rejected", "Expired", "Unreachable", "Sent"]);

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let i = 0; i < left.length; i++) mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return mismatch === 0;
}

async function hmacHex(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function verifySignature(request: Request, rawBody: string, secrets: string[]): Promise<boolean> {
  const header = request.headers.get("X-MobileSasa-Signature") ?? "";
  const parts = new Map(header.split(",").map(part => {
    const separator = part.indexOf("=");
    return separator < 0 ? ["", ""] : [part.slice(0, separator).trim(), part.slice(separator + 1).trim()];
  }));
  const timestamp = parts.get("t") ?? "";
  const supplied = (parts.get("v1") ?? "").toLowerCase();
  if (!/^\d{10}$/.test(timestamp) || !/^[a-f0-9]{64}$/.test(supplied)) return false;

  const timestampNumber = Number(timestamp);
  if (!Number.isSafeInteger(timestampNumber) ||
      Math.abs(Math.floor(Date.now() / 1000) - timestampNumber) > REPLAY_WINDOW_SECONDS) return false;

  const signedPayload = timestamp + "." + rawBody;
  for (const secret of secrets) {
    const expected = await hmacHex(secret, signedPayload);
    if (constantTimeEqual(expected, supplied)) return true;
  }
  return false;
}

function parseTimestamp(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

Deno.serve(async request => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ error: "Expected application/json" }, 415);
  }

  const webhookSecret = Deno.env.get("MOBILESASA_WEBHOOK_SECRET") ?? "";
  const previousSecret = Deno.env.get("MOBILESASA_WEBHOOK_SECRET_PREVIOUS") ?? "";
  const secrets = [webhookSecret, previousSecret].filter(Boolean);
  if (secrets.length === 0) return json({ error: "Webhook is not configured" }, 503);

  const rawBody = await request.text();
  if (encoder.encode(rawBody).length > MAX_BODY_BYTES) return json({ error: "Payload too large" }, 413);

  // The account-level callback may also include the raw secret header. Never rely on it
  // alone: the HMAC signature is required for every callback URL.
  const suppliedSecret = request.headers.get("X-MobileSasa-Secret");
  if (suppliedSecret && !secrets.some(secret => constantTimeEqual(secret, suppliedSecret))) {
    return json({ error: "Invalid webhook credentials" }, 401);
  }
  if (!await verifySignature(request, rawBody, secrets)) {
    return json({ error: "Invalid or expired webhook signature" }, 401);
  }

  let report: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json({ error: "Invalid delivery report" }, 400);
    }
    report = parsed as Record<string, unknown>;
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const reference = typeof report.reference === "string" ? report.reference.trim() : "";
  const status = typeof report.status === "string" ? report.status.trim() : "";
  if (!reference || reference.length > 200 || !VALID_STATUSES.has(status)) {
    return json({ error: "Delivery report is missing a valid reference or status" }, 400);
  }

  const dlr = report.dlr && typeof report.dlr === "object" && !Array.isArray(report.dlr)
    ? report.dlr as Record<string, unknown>
    : {};
  const costValue = typeof report.cost === "string" || typeof report.cost === "number"
    ? String(report.cost)
    : null;
  if (costValue !== null && !/^\d{1,8}(?:\.\d{1,4})?$/.test(costValue)) {
    return json({ error: "Invalid delivery report cost" }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({ error: "Delivery report storage is not configured" }, 503);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const row = {
    reference,
    status,
    delivery_status: typeof report.deliveryStatus === "string" ? report.deliveryStatus.slice(0, 200) : null,
    delivery_time: typeof report.deliveryTime === "string" ? report.deliveryTime.slice(0, 40) : null,
    tracking_id: typeof report.trackingId === "string" ? report.trackingId.slice(0, 200) : null,
    msisdn: typeof report.msisdn === "string" ? report.msisdn.slice(0, 40) : null,
    cost: costValue,
    sender: typeof report.sender === "string" ? report.sender.slice(0, 100) : null,
    gateway: typeof dlr.gateway === "string" ? dlr.gateway.slice(0, 50) : null,
    delivery_code: typeof dlr.delivery_code === "string" || typeof dlr.delivery_code === "number"
      ? String(dlr.delivery_code).slice(0, 30)
      : null,
    description: typeof dlr.description === "string" ? dlr.description.slice(0, 200) : null,
    provider_created_at: parseTimestamp(dlr.created_at),
    provider_updated_at: parseTimestamp(dlr.updated_at),
    payload: report,
    received_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { error } = await admin
    .from("mobilesasa_delivery_reports")
    .upsert(row, { onConflict: "reference,status" });
  if (error) {
    // Return 5xx so Mobile Sasa retries; do not acknowledge a report we failed to save.
    return json({ error: "Could not persist delivery report" }, 500);
  }

  return json({ received: true });
});
