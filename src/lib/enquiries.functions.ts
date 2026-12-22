import { createServerFn } from "@tanstack/react-start";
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