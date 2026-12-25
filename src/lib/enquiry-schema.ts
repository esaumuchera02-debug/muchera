import { z } from "zod";
import { findService } from "./service-catalog";
import { contact } from "./site";
import { paymentPreferenceSchema, paymentPreferenceLabels } from "./creative-payments";

const required = (max = 1000) => z.string().trim().min(1, "This field is required.").max(max, `Use no more than ${max} characters.`);
const optional = (max = 1000) => z.string().trim().max(max).default("");
const deadline = required(10).refine(value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value, "Choose a valid deadline.");
const links = optional(1500).refine(value => !value || value.split(/\s+/).every(link => { try { return ["https:", "http:"].includes(new URL(link).protocol); } catch { return false; } }), "Use full http or https links, separated by spaces or new lines.");
const base = { serviceSlug: required(100), name: required(100), email: z.string().trim().email("Enter a valid email address.").max(255), phone: required(30).regex(/^\+?[\d\s()\-]{7,30}$/, "Enter a valid phone number.") };
export const enquirySchema = z.discriminatedUnion("department", [
  z.object({ ...base, department: z.literal("printing"), details: z.object({ product: required(150), quantity: z.coerce.number().int("Use a whole number.").min(1, "Enter at least one item."), size: required(100), finishing: required(200), instructions: optional(3000), fulfilment: z.enum(["collection", "delivery"]), deliveryAddress: optional(500) }).superRefine((v, ctx) => { if (v.fulfilment === "delivery" && !v.deliveryAddress) ctx.addIssue({ code: "custom", path: ["deliveryAddress"], message: "Enter a delivery address or area." }); }) }),
  z.object({ ...base, department: z.literal("design"), details: z.object({ category: required(150), description: required(3000), style: required(300), deadline, references: links, projectLinks: links, brandAssetsLink: links, websiteType: optional(100), websitePages: optional(1500), websiteFeatures: optional(2000), websitePlatform: optional(100), domainHosting: optional(300), maintenance: optional(300), packageType: z.enum(["single_project", "multi_asset_pack", "ongoing_monthly"]).default("single_project"), turnaround: z.enum(["flexible", "standard", "urgent"]).default("standard"), designDeliverables: z.array(z.enum(["print_ready", "social_formats", "editable_sources", "brand_guidelines", "mockups"])).max(5).default([]), paymentPreference: paymentPreferenceSchema.default("discuss") }) }),
  z.object({ ...base, department: z.literal("motion"), details: z.object({ videoType: required(150), duration: required(100), platform: required(100), requirements: required(3000), references: links, projectLinks: links, rawFootageLink: links, format: z.enum(["9:16", "16:9", "1:1", "multiple"]).default("9:16"), addOns: z.array(z.enum(["captions", "music_sound", "motion_titles", "colour_grading", "cutdowns"])).max(5).default([]), packageType: z.enum(["single_project", "multi_asset_pack", "ongoing_monthly"]).default("single_project"), turnaround: z.enum(["flexible", "standard", "urgent"]).default("standard"), deadline, paymentPreference: paymentPreferenceSchema.default("discuss") }) }),
]).superRefine((value, ctx) => { if (!findService(value.department, value.serviceSlug)) ctx.addIssue({ code: "custom", path: ["serviceSlug"], message: "Choose an available service." }); });
export type Enquiry = z.infer<typeof enquirySchema>;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 20 * 1024 * 1024;
export const MAX_FILES = 3;
export const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf", "video/mp4", "video/quicktime", "audio/mpeg", "audio/wav"];
export function validateFiles(files: { size: number; type: string }[]) {
  if (files.length > MAX_FILES) return "Attach up to 3 files.";
  if (files.some(f => !FILE_TYPES.includes(f.type))) return "Use JPG, PNG, WebP, PDF, MP4, MOV, MP3 or WAV files.";
  if (files.some(f => f.size <= 0 || f.size > MAX_FILE_BYTES)) return "Each file must be non-empty and no larger than 10 MB.";
  if (files.reduce((n, f) => n + f.size, 0) > MAX_TOTAL_BYTES) return "Attachments must total no more than 20 MB.";
  return null;
}
const labels: Record<string, string> = { packageType: "Package type", turnaround: "Turnaround", projectLinks: "Project links / large files", brandAssetsLink: "Brand assets / references", websiteType: "Website type", websitePages: "Pages and structure", websiteFeatures: "Website features", websitePlatform: "Platform / technology", domainHosting: "Domain and hosting", maintenance: "Ongoing maintenance", rawFootageLink: "Raw footage link", format: "Format / aspect ratio", addOns: "Motion add-ons", designDeliverables: "Intended use / deliverables", product: "Product", quantity: "Quantity", size: "Size", finishing: "Paper / finishing", instructions: "Instructions", fulfilment: "Collection / delivery", deliveryAddress: "Delivery area", category: "Design category", description: "Project description", style: "Preferred style", deadline: "Deadline", references: "Reference links", videoType: "Video type", duration: "Video duration", platform: "Platform", requirements: "Editing requirements", paymentPreference: "Payment preference" };
export function whatsappEnquiry(value: Enquiry, filenames: string[], reference: string) {
  const validated = enquirySchema.parse(value);
  const service = findService(validated.department, validated.serviceSlug);
  const lines = [`Hello Muchera, I'd like a quote for ${service?.name ?? validated.serviceSlug}.`, `Enquiry: ${reference}`, `Name: ${validated.name}`, `Email: ${validated.email}`, `Phone: ${validated.phone}`, ...Object.entries(validated.details).filter(([, v]) => v !== "").map(([k, v]) => `${labels[k] ?? k}: ${k === "paymentPreference" ? paymentPreferenceLabels[v as keyof typeof paymentPreferenceLabels] : v}`)];
  if (filenames.length) lines.push(`Files saved with enquiry: ${filenames.join(", ")}`);
  return `${contact.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
}