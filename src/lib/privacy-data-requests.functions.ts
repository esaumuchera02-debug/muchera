import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { reservePublicIntakeRateLimit } from "./public-intake-rate-limit.server";
import { requireRegisteredSupabaseAuth } from "./registered-account.middleware";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const privacyRequestLabels: Record<string, string> = { access: "Access", correction: "Correction", deletion: "Deletion", objection: "Objection", restriction: "Restriction", withdrawal: "Withdrawal", portability: "Data portability", other: "Other" };
const privacyStatusLabels: Record<string, string> = { received: "Received", identity_check: "Identity check", in_review: "In review", partially_completed: "Partially completed", completed: "Completed", declined: "Declined" };
async function sendPrivacyNotification(to: string, kind: string, data: Record<string, unknown>, idempotencyKey: string) {
  try {
    if (!to) { console.warn("[PRIVACY EMAIL] Admin recipient is not configured; notification skipped."); return; }
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    await sendTemplateEmail("privacy-request", to, { idempotencyKey, templateData: { ...data, kind } });
  } catch (error) {
    console.error("[PRIVACY EMAIL] Notification failed", { kind, errorType: error instanceof Error ? error.name : "unknown" });
  }
}
function privacyAdminEmail() { return process.env["ADMIN_NOTIFICATION_EMAIL"]?.trim() || ""; }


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

    const reference = row.id as string;
    const payload = { name: data.name, email, reference, requestType: privacyRequestLabels[data.requestType], status: "Received", portalUrl: "https://muchera.co.ke/data-request" };
    await Promise.all([
      sendPrivacyNotification(email, "client_received", payload, `privacy:${reference}:client-received`),
      sendPrivacyNotification(privacyAdminEmail(), "admin_received", payload, `privacy:${reference}:admin-received`),
    ]);
    return { received: true, reference };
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


// Authenticated client view: match only the verified account email and never
// expose the private request narrative or internal admin decision notes.
export const getMyPrivacyDataRequests = createServerFn({ method: "GET" })
  .middleware([requireRegisteredSupabaseAuth])
  .handler(async ({ context }) => {
    const email = context.registeredUser.email?.trim().toLowerCase();
    if (!email) throw new Error("A verified email address is required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: rows, error } = await db
      .from("privacy_data_requests")
      .select("id,request_type,status,identity_status,created_at,updated_at,completed_at")
      .eq("requester_email", email)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error("Your privacy requests could not be loaded. Please try again.");
    const requests = (rows ?? []) as Array<{id:string;request_type:string;status:string;identity_status:string;created_at:string;updated_at:string;completed_at:string|null}>;
    if (!requests.length) return [];
    const { data: events, error: eventsError } = await db
      .from("privacy_data_request_events")
      .select("id,request_id,event_type,old_status,new_status,old_identity_status,new_identity_status,created_at")
      .in("request_id", requests.map(row => row.id))
      .order("created_at", { ascending: false })
      .limit(200);
    if (eventsError) throw new Error("Your privacy request history could not be loaded. Please try again.");
    return requests.map(request => ({
      ...request,
      events: (events ?? []).filter((event: {request_id:string}) => event.request_id === request.id).map((event: any) => ({
        id: event.id, eventType: event.event_type, oldStatus: event.old_status,
        newStatus: event.new_status, oldIdentityStatus: event.old_identity_status,
        newIdentityStatus: event.new_identity_status, createdAt: event.created_at,
      })),
    }));
  });


// A client can complete identity verification only from a registered account
// whose confirmed email exactly matches the email on the request. Admins first
// move the request to verification_requested; this endpoint never accepts an
// email or identity status supplied by the browser.
export const confirmMyPrivacyRequestIdentity = createServerFn({ method: "POST" })
  .middleware([requireRegisteredSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ reference: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const email = context.registeredUser.email?.trim().toLowerCase();
    if (!email) throw new Error("A verified email address is required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: request, error: lookupError } = await db
      .from("privacy_data_requests")
      .select("id,requester_name,request_type,identity_status")
      .eq("id", data.reference)
      .eq("requester_email", email)
      .maybeSingle();
    if (lookupError || !request) throw new Error("We couldn't find a request linked to this verified account.");
    if (request.identity_status === "verified") return { verified: true };
    if (request.identity_status !== "verification_requested") {
      throw new Error("The studio has not requested identity confirmation for this request yet.");
    }
    const { data: updatedRequest, error } = await db
      .from("privacy_data_requests")
      .update({ identity_status: "verified", updated_at: new Date().toISOString() })
      .eq("id", data.reference)
      .eq("requester_email", email)
      .eq("identity_status", "verification_requested")
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("[PRIVACY IDENTITY] Update failed", { code: error.code });
      throw new Error("We couldn't confirm your identity. Please try again.");
    }
    if (!updatedRequest) {
      // A concurrent confirmation may have completed the update after our first read.
      const { data: latest, error: latestError } = await db
        .from("privacy_data_requests")
        .select("identity_status")
        .eq("id", data.reference)
        .eq("requester_email", email)
        .maybeSingle();
      if (latestError || latest?.identity_status !== "verified") {
        throw new Error("Your identity confirmation was not saved. Refresh the page and try again. If the button remains available, contact the studio.");
      }
    }
    await sendPrivacyNotification(privacyAdminEmail(), "identity_verified", { name: request.requester_name, reference: request.id, requestType: privacyRequestLabels[request.request_type] }, `privacy:${request.id}:identity-verified`);
    return { verified: true };
  });


export const updatePrivacyDataRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    reference: z.string().uuid(),
    status: z.enum(["received", "identity_check", "in_review", "partially_completed", "completed", "declined"]),
    identityStatus: z.enum(["not_verified", "verification_requested", "verified"]),
    decisionNotes: z.string().trim().max(2000).optional().default(""),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Studio admin access required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: current, error: readError } = await db.from("privacy_data_requests").select("id,requester_name,requester_email,request_type,status,identity_status").eq("id", data.reference).maybeSingle();
    if (readError || !current) throw new Error("Privacy request not found.");
    if (data.identityStatus === "verified" && current.identity_status !== "verified") throw new Error("The client must confirm identity from their signed-in portal.");
    if (data.identityStatus !== "verified" && ["partially_completed", "completed", "declined"].includes(data.status)) throw new Error("Verify the requester before recording a final or partial decision.");
    const updatedAt = new Date().toISOString();
    const { error: updateError } = await db.from("privacy_data_requests").update({ status: data.status, identity_status: data.identityStatus, decision_notes: data.decisionNotes.trim() || null, completed_at: data.status === "completed" ? updatedAt : null, updated_at: updatedAt }).eq("id", data.reference);
    if (updateError) throw new Error("The privacy request could not be updated.");
    const payload = { name: current.requester_name, reference: current.id, requestType: privacyRequestLabels[current.request_type], status: privacyStatusLabels[data.status], portalUrl: "https://muchera.co.ke/projects" };
    const jobs: Promise<void>[] = [];
    if (current.identity_status !== data.identityStatus && data.identityStatus === "verification_requested") jobs.push(sendPrivacyNotification(current.requester_email, "identity_requested", payload, `privacy:${current.id}:identity-requested`));
    if (current.status !== data.status) jobs.push(sendPrivacyNotification(current.requester_email, "status_update", payload, `privacy:${current.id}:status:${data.status}:${updatedAt}`));
    await Promise.all(jobs);
    return { updated: true };
  });
