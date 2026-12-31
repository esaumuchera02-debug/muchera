import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function isKenyanPhone(value: string): boolean {
  return /^(?:\+254|254)?(?:7|1)\d{8}$/.test(value.replace(/[\s()-]/g, ""));
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = request.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const apiToken = Deno.env.get("MOBILESASA_API_TOKEN");
  const senderID = Deno.env.get("MOBILESASA_SENDER_ID") || "MOBILESASA";

  if (!supabaseUrl || !anonKey || !apiToken) {
    return json({ error: "SMS service is not configured" }, 503);
  }
  if (!authorization?.startsWith("Bearer ")) {
    return json({ error: "Authentication required" }, 401);
  }

  // Authenticate the caller and verify the admin role using their own JWT.
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: "Authentication required" }, 401);

  const { data: isAdmin, error: roleError } = await userClient.rpc("has_role", {
    _user_id: userData.user.id,
    _role: "admin",
  });
  if (roleError || isAdmin !== true) return json({ error: "Administrator access required" }, 403);

  let input: { phone?: unknown; message?: unknown };
  try {
    input = await request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";
  const normalizedPhone = phone.replace(/[\s()-]/g, "");

  if (!isKenyanPhone(normalizedPhone)) {
    return json({ error: "Enter a valid Kenyan mobile number, e.g. 0712345678 or 254712345678." }, 400);
  }
  if (!message || message.length > 1000 || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(message)) {
    return json({ error: "Message must contain 1–1000 valid characters." }, 400);
  }

  try {
    const providerResponse = await fetch("https://api.mobilesasa.com/v1/send/message", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ senderID, phone: normalizedPhone, message }),
      signal: AbortSignal.timeout(15000),
    });

    let result: { status?: boolean; responseCode?: string; message?: string; messageId?: string };
    try {
      result = await providerResponse.json();
    } catch {
      return json({ error: "SMS provider returned an unreadable response." }, 502);
    }

    if (!providerResponse.ok || result.status !== true || result.responseCode !== "0200") {
      return json({
        error: "SMS provider did not accept the message.",
        providerCode: result.responseCode ?? null,
        providerMessage: result.message ?? null,
      }, 502);
    }

    // "Accepted" means Mobile Sasa queued the SMS; handset delivery is confirmed separately by DLR.
    return json({
      status: "accepted",
      messageId: result.messageId ?? null,
      senderID,
      message: "Mobile Sasa accepted the SMS. Delivery is not yet confirmed.",
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return json({ error: timedOut ? "SMS provider request timed out." : "Could not reach the SMS provider." }, 502);
  }
});
