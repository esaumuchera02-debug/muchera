import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const publishingEnquirySchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(7).max(30),
  bookTitle: z.string().trim().max(200).optional().default(""),
  wordCount: z.string().trim().max(50).optional().default(""),
  copies: z.string().trim().max(50).optional().default(""),
  deadline: z.string().trim().max(20).optional().default(""),
  format: z.string().trim().max(50).optional().default(""),
  services: z.string().trim().max(1000).optional().default(""),
  details: z.string().trim().min(20).max(4000),
  fileLink: z.string().trim().max(1000).optional().default(""),
});

export const createPublishingEnquiry = createServerFn({ method: "POST" })
  .inputValidator((input: Record<string, string>) => publishingEnquirySchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("service_enquiries").insert({
      service_slug: "book-publishing",
      department: "design",
      service_name: "Book Publishing & Production",
      customer_name: data.name,
      email: data.email,
      phone: data.phone,
      details: {
        bookTitle: data.bookTitle,
        wordCount: data.wordCount,
        copies: data.copies,
        deadline: data.deadline,
        format: data.format,
        services: data.services,
        description: data.details,
        manuscriptLink: data.fileLink,
        fulfilmentModel: "hybrid",
      },
      attachments: [],
    });
    if (error) {
      console.error("[PUBLISHING] Could not save enquiry", { code: error.code, message: error.message });
      throw new Error("We couldn't save your publishing enquiry. Please try again.");
    }
    return { success: true };
  });
