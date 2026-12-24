import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { enquirySchema, validateFiles } from "./enquiry-schema";
import { findService } from "./service-catalog";
import { reservePublicIntakeRateLimit } from "./public-intake-rate-limit.server";

export const submitEnquiry = createServerFn({ method: "POST" })
  .inputValidator((input: FormData) => {
    if (!(input instanceof FormData)) throw new Error("Invalid submission.");
    if (input.get("privacyAcknowledged") !== "true" || input.get("ageConfirmation") !== "true") {
      throw new Error("Confirm the privacy notice and age/guardian declaration before submitting.");
    }
    const raw = input.get("enquiry");
    if (typeof raw !== "string" || raw.length > 15000) throw new Error("Invalid enquiry details.");
    const enquiry = enquirySchema.parse(JSON.parse(raw));
    const files = input.getAll("files").filter((v): v is File => typeof v !== "string");
    const error = validateFiles(files);
    if (error) throw new Error(error);
    return { enquiry, files };
  })
  .handler(async ({ data }) => {
    // Public, insert-only intake: validated visitors never receive database or file read capabilities.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const service = findService(data.enquiry.department, data.enquiry.serviceSlug);
    if (!service) throw new Error("Service unavailable.");
    await reservePublicIntakeRateLimit("service_enquiry");
    const id = crypto.randomUUID();
    const attachments: { path: string; name: string; type: string; size: number }[] = [];
    try {
      for (const file of data.files) {
        const path = `${id}/${crypto.randomUUID()}`;
        const { error } = await supabaseAdmin.storage.from("enquiry-files").upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw new Error("Your attachment could not be uploaded. Please try again.");
        attachments.push({ path, name: file.name.replace(/[\x00-\x1f]/g, "").slice(0, 200), type: file.type, size: file.size });
      }
      const consentRecordedAt = new Date().toISOString();
      const { error } = await (supabaseAdmin as any).from("service_enquiries").insert({
        id, service_slug: service.slug, department: service.department, service_name: service.name,
        customer_name: data.enquiry.name, email: data.enquiry.email, phone: data.enquiry.phone,
        details: data.enquiry.details, attachments,
        privacy_acknowledged_at: consentRecordedAt,
        age_or_guardian_confirmed_at: consentRecordedAt,
        privacy_notice_version: "2026-12-22",
      });
      if (error) throw new Error("Your enquiry could not be saved. Please try again.");
      return { id, filenames: attachments.map(a => a.name) };
    } catch (error) {
      if (attachments.length) await supabaseAdmin.storage.from("enquiry-files").remove(attachments.map(a => a.path));
      throw error;
    }
  });

/** Promote an enquiry into a private project owned by the verified account using the same email. */
export const convertServiceEnquiry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const value = input as { enquiryId?: unknown };
    if (typeof value?.enquiryId !== "string" || !/^[0-9a-f-]{36}$/i.test(value.enquiryId)) throw new Error("Invalid service enquiry.");
    return { enquiryId: value.enquiryId };
  })
  .handler(async ({ data, context }) => {
    const access = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (access.error || !access.data) throw new Error("Only the studio can convert service enquiries.");
    const { data: converted, error } = await (context.supabase as any).rpc("convert_service_enquiry_to_project", { p_enquiry_id: data.enquiryId });
    if (error || !converted) {
      const message = error?.message ?? "The enquiry could not be converted.";
      if (message.includes("client must create an account")) throw new Error("This client needs to create a Muchera account and verify this same email address before conversion. The enquiry and attachments are safe.");
      throw new Error(message);
    }
    const result = converted as { project_id: string; already_converted: boolean; contact_email: string; contact_name: string; title: string };
    let notificationEmail: "sent" | "suppressed" | "failed" | "not_needed" = "not_needed";
    if (!result.already_converted) {
      try {
        const { sendTemplateEmail } = await import("./email-templates/send-email");
        const sent = await sendTemplateEmail("project-update", result.contact_email, {
          idempotencyKey: "enquiry-converted:" + data.enquiryId,
          templateData: {
            name: result.contact_name, title: result.title, reference: result.project_id.slice(0, 8),
            status: "Brief review",
            note: "Your enquiry has been added to your private Muchera project workspace. Sign in with this email address to follow progress and continue the conversation with the studio.",
            updatedAt: new Date().toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT",
            projectUrl: "https://muchera.co.ke/projects/" + result.project_id,
          },
        });
        notificationEmail = sent.sent ? "sent" : "suppressed";
      } catch { notificationEmail = "failed"; }
    }
    return { projectId: result.project_id, alreadyConverted: result.already_converted, notificationEmail };
  });
