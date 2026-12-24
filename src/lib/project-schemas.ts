import { z } from "zod";
import { serviceCatalog } from "./service-catalog";
import { paymentPreferenceSchema, paymentStageSchema } from "./creative-payments";

export const projectStatuses = ["submitted", "reviewing", "quoted", "in_progress", "client_review", "approved", "delivered"] as const;
export const projectStatusLabels: Record<typeof projectStatuses[number], string> = { submitted: "Submitted", reviewing: "Brief review", quoted: "Quote sent", in_progress: "In progress", client_review: "Client review", approved: "Approved", delivered: "Completed" };
export const projectDraftKey = "muchera-project-draft";
export const kenyanPhoneSchema = z.string().trim().min(1, "Enter your M-PESA phone number").transform(value => {
  const digits = value.replace(/\D/g, "");
  return digits.startsWith("0") ? `254${digits.slice(1)}` : digits;
}).pipe(z.string().regex(/^254[71]\d{8}$/, "Use a valid Kenyan number: 07XXXXXXXX, 01XXXXXXXX or 254XXXXXXXXX"));
export const projectBaseInput = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(15).max(6000),
  service_slug: z.string().refine(slug => serviceCatalog.some(s => s.slug === slug && s.slug !== "phone-accessories"), "Choose a studio service"),
  contact_name: z.string().trim().min(2).max(120),
  contact_email: z.string().trim().email().max(254),
  contact_phone: kenyanPhoneSchema,
  payment_preference: paymentPreferenceSchema.default("discuss"),
});
export const projectInput = projectBaseInput.superRefine((value, ctx) => {
  const service = serviceCatalog.find(item => item.slug === value.service_slug);
  if (value.payment_preference !== "discuss" && service?.department === "printing") ctx.addIssue({ code: "custom", path: ["payment_preference"], message: "Payment protection choices apply to design and motion projects" });
});
export const deliveryFileSchema = z.object({ path: z.string().min(1).max(300).regex(/^[a-f0-9-]+\/[a-f0-9-]+\.[a-z0-9]+$/), name: z.string().min(1).max(180) });
export const projectUpdateInput = z.object({ id: z.string().uuid(), status: z.enum(projectStatuses), progress_note: z.string().trim().max(3000), delivery_files: z.array(deliveryFileSchema).max(10), payment_stage: paymentStageSchema }).superRefine((value, ctx) => {
  if (value.delivery_files.some(file => !file.path.startsWith(`${value.id}/`))) ctx.addIssue({ code: "custom", message: "Delivery files must belong to this project" });
  if (value.status === "delivered" && value.delivery_files.length === 0 && value.progress_note.length < 3) ctx.addIssue({ code: "custom", message: "Add delivery files or a delivery confirmation" });
});