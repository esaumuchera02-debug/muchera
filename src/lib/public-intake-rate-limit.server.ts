import { getRequestIP } from "@tanstack/react-start/server";

export const PUBLIC_INTAKE_RATE_LIMITS = {
  service_enquiry: { maxRequests: 10, windowSeconds: 600 },
  privacy_data_request: { maxRequests: 5, windowSeconds: 86400 },
  privacy_data_request_status: { maxRequests: 10, windowSeconds: 600 },
  // OTP sends are a separate authenticated action; never charge them to status lookups.
  privacy_identity_otp: { maxRequests: 20, windowSeconds: 600 },
} as const;

export type PublicIntakeScope = keyof typeof PUBLIC_INTAKE_RATE_LIMITS;

export async function reservePublicIntakeRateLimit(scope: PublicIntakeScope): Promise<void> {
  const ip = getRequestIP({ xForwardedFor: true });
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!ip || !secret) {
    throw new Error("This form is temporarily unavailable. Please contact the studio directly.");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode("muchera-public-intake-v1:" + scope + ":" + ip.trim().toLowerCase()),
  );
  const clientKey = Array.from(new Uint8Array(signature), value => value.toString(16).padStart(2, "0")).join("");
  const limits = PUBLIC_INTAKE_RATE_LIMITS[scope];
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).rpc("consume_public_intake_rate_limit", {
    p_scope: scope,
    p_client_key: clientKey,
    p_max_requests: limits.maxRequests,
    p_window_seconds: limits.windowSeconds,
  });

  if (error || data !== true) {
    if (error) console.error("[PUBLIC INTAKE] Rate-limit reservation failed", { scope, code: error.code });
    throw new Error(scope === "service_enquiry"
      ? "Too many enquiries were submitted from this connection. Please wait 10 minutes and try again."
      : scope === "privacy_data_request_status"
        ? "Too many status checks were submitted from this connection. Please wait 10 minutes and try again."
        : scope === "privacy_identity_otp"
          ? "Too many verification emails were requested from this connection. Please wait 10 minutes and try again."
          : "Too many privacy requests were submitted from this connection. Please wait up to 24 hours or contact the studio.");
  }
}
