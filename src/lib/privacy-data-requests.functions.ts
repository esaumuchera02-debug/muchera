import { createServerFn } from "@tanstack/react-start";
import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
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
      .select("id,request_type,status,identity_status,created_at,updated_at,completed_at,response_file_path,response_file_name,response_uploaded_at")
      .eq("requester_email", email)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error("Your privacy requests could not be loaded. Please try again.");
    const requests = (rows ?? []) as Array<{id:string;request_type:string;status:string;identity_status:string;created_at:string;updated_at:string;completed_at:string|null;response_file_path:string|null;response_file_name:string|null;response_uploaded_at:string|null}>;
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
      responseAvailable: request.status === "completed" && request.identity_status === "verified" && !!request.response_file_path,
      responseFileName: request.response_file_name,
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
const privacyOtpInput = z.object({ reference: z.string().uuid() });

export const requestMyPrivacyIdentityOtp = createServerFn({ method: "POST" })
  .middleware([requireRegisteredSupabaseAuth])
  .inputValidator((input: unknown) => privacyOtpInput.parse(input))
  .handler(async ({ data, context }) => {
    const email = context.registeredUser.email?.trim().toLowerCase();
    if (!email) throw new Error("A verified email address is required.");
    await reservePublicIntakeRateLimit("privacy_identity_otp");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: request, error } = await db.from("privacy_data_requests").select("id,requester_name,request_type,identity_status").eq("id", data.reference).eq("requester_email", email).maybeSingle();
    if (error || !request) throw new Error("We couldn't find a request linked to this verified account.");
    if (request.identity_status === "verified") return { sent: true, alreadyVerified: true };
    if (request.identity_status !== "verification_requested") throw new Error("The studio has not requested identity verification for this request yet.");
    const { data: existing, error: existingError } = await db.from("privacy_data_request_otps").select("resend_after").eq("request_id", request.id).maybeSingle();
    if (existingError) throw new Error("We couldn't start verification. Please try again.");
    if (existing?.resend_after && new Date(existing.resend_after).getTime() > Date.now()) throw new Error("A code was sent recently. Please wait before requesting another one.");
    const code = randomInt(0, 1000000).toString().padStart(6, "0");
    const salt = randomBytes(16).toString("hex");
    const otpSecret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
    if (!otpSecret) throw new Error("Verification is temporarily unavailable.");
    const codeHash = createHmac("sha256", otpSecret).update(salt + ":" + code).digest("hex");
    const now = new Date();
    const { error: saveError } = await db.from("privacy_data_request_otps").upsert({ request_id: request.id, code_hash: codeHash, code_salt: salt, expires_at: new Date(now.getTime() + 600000).toISOString(), resend_after: new Date(now.getTime() + 60000).toISOString(), attempts: 0, consumed_at: null, created_at: now.toISOString() }, { onConflict: "request_id" });
    if (saveError) throw new Error("We couldn't start verification. Please try again.");
    try {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      await sendTemplateEmail("privacy-request", email, { idempotencyKey: "privacy:" + request.id + ":identity-otp:" + salt, templateData: { kind: "identity_otp", name: request.requester_name, reference: request.id, requestType: privacyRequestLabels[request.request_type], otp: code, expiresMinutes: 10 } });
    } catch (sendError) {
      await db.from("privacy_data_request_otps").delete().eq("request_id", request.id).eq("code_salt", salt);
      console.error("[PRIVACY OTP] Email delivery failed", { errorType: sendError instanceof Error ? sendError.name : "unknown" });
      throw new Error("We couldn't send your verification code. Please try again shortly.");
    }
    return { sent: true, expiresInSeconds: 600, resendInSeconds: 60 };
  });

export const verifyMyPrivacyIdentityOtp = createServerFn({ method: "POST" })
  .middleware([requireRegisteredSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ reference: z.string().uuid(), code: z.string().regex(/^\d{6}$/, "Enter the six-digit code.") }).parse(input))
  .handler(async ({ data, context }) => {
    const email = context.registeredUser.email?.trim().toLowerCase();
    if (!email) throw new Error("A verified email address is required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: request, error: requestError } = await db.from("privacy_data_requests").select("id,requester_name,request_type,identity_status").eq("id", data.reference).eq("requester_email", email).maybeSingle();
    if (requestError || !request) throw new Error("We couldn't find a request linked to this verified account.");
    if (request.identity_status === "verified") return { verified: true };
    if (request.identity_status !== "verification_requested") throw new Error("Identity verification is not currently requested.");
    const { data: otp, error: otpError } = await db.from("privacy_data_request_otps").select("id,code_hash,code_salt,expires_at,attempts,consumed_at").eq("request_id", request.id).maybeSingle();
    if (otpError || !otp) throw new Error("Request a verification code first.");
    if (otp.consumed_at) throw new Error("This code has already been used. Request a new code.");
    if (new Date(otp.expires_at).getTime() <= Date.now()) throw new Error("This code has expired. Request a new one.");
    if (otp.attempts >= 5) throw new Error("Too many incorrect attempts. Request a new code.");
    const otpSecret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
    if (!otpSecret) throw new Error("Verification is temporarily unavailable.");
    const submittedHash = createHmac("sha256", otpSecret).update(otp.code_salt + ":" + data.code).digest("hex");
    const expected = Buffer.from(otp.code_hash, "hex");
    const submitted = Buffer.from(submittedHash, "hex");
    const matches = expected.length === submitted.length && timingSafeEqual(expected, submitted);
    const attempts = otp.attempts + 1;
    if (!matches) {
      await db.from("privacy_data_request_otps").update({ attempts }).eq("id", otp.id).is("consumed_at", null);
      throw new Error(attempts >= 5 ? "Too many incorrect attempts. Request a new code." : "That code is incorrect. Check it and try again.");
    }
    const { data: consumed, error: consumeError } = await db.from("privacy_data_request_otps").update({ consumed_at: new Date().toISOString(), attempts }).eq("id", otp.id).is("consumed_at", null).lt("attempts", 5).select("id").maybeSingle();
    if (consumeError || !consumed) throw new Error("This code is no longer valid. Request a new code.");
    const { data: updated, error: updateError } = await db.from("privacy_data_requests").update({ identity_status: "verified", updated_at: new Date().toISOString() }).eq("id", request.id).eq("requester_email", email).eq("identity_status", "verification_requested").select("id").maybeSingle();
    if (updateError || !updated) throw new Error("The code was accepted, but we couldn't save verification. Please contact the studio.");
    await sendPrivacyNotification(privacyAdminEmail(), "identity_verified", { name: request.requester_name, reference: request.id, requestType: privacyRequestLabels[request.request_type] }, "privacy:" + request.id + ":identity-verified");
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
    const { data: current, error: readError } = await db.from("privacy_data_requests").select("id,requester_name,requester_email,request_type,status,identity_status,response_file_path").eq("id", data.reference).maybeSingle();
    if (readError || !current) throw new Error("Privacy request not found.");
    if (data.identityStatus === "verified" && current.identity_status !== "verified") throw new Error("The client must confirm identity from their signed-in portal.");
    if (data.identityStatus !== "verified" && ["partially_completed", "completed", "declined"].includes(data.status)) throw new Error("Verify the requester before recording a final or partial decision.");\n    if (data.status === "completed" && current.request_type === "access" && !current.response_file_path) throw new Error("Attach the client-facing personal-data response PDF before completing an access request.");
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


const privacyResponseInput = z.object({ reference: z.string().uuid(), path: z.string().min(1).max(500), fileName: z.string().trim().min(1).max(180) });

export const attachPrivacyRequestResponse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => privacyResponseInput.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Studio admin access required.");
    const expectedPrefix = "requests/" + data.reference + "/";
    if (!data.path.startsWith(expectedPrefix) || data.path.includes("..")) throw new Error("Invalid response document location.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: objects, error: storageError } = await db.storage.from("privacy-request-responses").list("requests/" + data.reference);
    const objectName = data.path.slice(expectedPrefix.length);
    if (storageError || !objects?.some((item: {name:string}) => item.name === objectName)) throw new Error("Upload the response PDF before attaching it.");
    const { data: request, error: requestError } = await db.from("privacy_data_requests").select("id,status,identity_status").eq("id", data.reference).maybeSingle();
    if (requestError || !request) throw new Error("Privacy request not found.");
    if (request.identity_status !== "verified") throw new Error("Verify the requester before attaching a final response.");
    const { error } = await db.from("privacy_data_requests").update({
      response_file_path: data.path,
      response_file_name: data.fileName,
      response_uploaded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("id", data.reference);
    if (error) throw new Error("The response document could not be attached.");
    return { attached: true };
  });

export const getMyPrivacyRequestResponseUrl = createServerFn({ method: "POST" })
  .middleware([requireRegisteredSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ reference: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const email = context.registeredUser.email?.trim().toLowerCase();
    if (!email) throw new Error("A verified email address is required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: request, error } = await db.from("privacy_data_requests")
      .select("id,status,identity_status,response_file_path,response_file_name")
      .eq("id", data.reference).eq("requester_email", email).maybeSingle();
    if (error || !request) throw new Error("We couldn't find a request linked to this verified account.");
    if (request.status !== "completed" || request.identity_status !== "verified" || !request.response_file_path) {
      throw new Error("The final response document is not available yet.");
    }
    const { data: signed, error: signError } = await db.storage.from("privacy-request-responses").createSignedUrl(request.response_file_path, 60);
    if (signError || !signed?.signedUrl) throw new Error("The response document could not be prepared. Please try again.");
    return { url: signed.signedUrl, fileName: request.response_file_name || "Muchera-privacy-response.pdf" };
  });
