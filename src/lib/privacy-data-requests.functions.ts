import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { reservePublicIntakeRateLimit } from "./public-intake-rate-limit.server";

export const privacyDataRequestSchema = z.object({
  requestType: z.enum(["access", "correction", "deletion", "objection", "restriction", "withdrawal", "portability", "other"]),
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  recordReference: z.string().trim().max(160).optional().or(z.literal("")),
  details: z.string().trim().min(10).max(2000),
  website: z.string().max(200).optional().default(""),
});

export const submitPrivacyDataRequest = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => privacyDataRequestSchema.parse(input))
  .handler(async ({ data }) => {
    // Honeypot: silently accept automated submissions without storing them.
    if (data.website) return { received: true, reference: null };

    await reservePublicIntakeRateLimit("privacy_data_request");
    const email = data.email.toLowerCase();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;

    // Basic per-email abuse control. Do not retain visitor IP addresses for this intake.
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await db
      .from("privacy_data_requests")
      .select("id", { count: "exact", head: true })
      .eq("requester_email", email)
      .gte("created_at", since);
    if (countError) throw new Error("We couldn't accept your request right now. Please try again later.");
    if ((count ?? 0) >= 3) throw new Error("A request from this email was already received recently. Please contact the studio if you need help.");

    const { data: row, error } = await db
      .from("privacy_data_requests")
      .insert({
        request_type: data.requestType,
        requester_name: data.name,
        requester_email: email,
        requester_phone: data.phone || null,
        record_reference: data.recordReference || null,
        request_details: data.details,
      })
      .select("id")
      .single();
    if (error || !row) {
      console.error("[PRIVACY REQUEST] Intake failed", { code: error?.code });
      throw new Error("Your request couldn't be saved. Please try again or email the studio.");
    }

    return { received: true, reference: row.id as string };
  });


const privacyRequestStatusSchema = z.object({
  reference: z.string().uuid(),
  email: z.string().trim().email().max(254),
});

export const lookupPrivacyDataRequest = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => privacyRequestStatusSchema.parse(input))
  .handler(async ({ data }) => {
    await reservePublicIntakeRateLimit("privacy_data_request_status");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: row, error } = await db
      .from("privacy_data_requests")
      .select("id,request_type,status,identity_status,created_at,updated_at")
      .eq("id", data.reference)
      .eq("requester_email", data.email.toLowerCase())
      .maybeSingle();
    if (error) throw new Error("We couldn't check the request right now. Please try again later.");
    if (!row) throw new Error("We couldn't find a request matching those details. Check the reference and email address.");
    return { reference: row.id as string, requestType: row.request_type as string, status: row.status as string, identityStatus: row.identity_status as string, receivedAt: row.created_at as string, updatedAt: row.updated_at as string };
  });
