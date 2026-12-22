import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireRegisteredSupabaseAuth } from "./registered-account.middleware";

const supportTicketInput = z.object({
  subject: z.string().trim().min(4).max(140),
  category: z.enum(["order", "payment", "artwork", "delivery", "account", "other"]),
  reference: z.string().trim().max(100).default(""),
  message: z.string().trim().min(10).max(4000),
});

export const submitSupportTicket = createServerFn({ method: "POST" })
  .middleware([requireRegisteredSupabaseAuth])
  .inputValidator((input: unknown) => supportTicketInput.parse(input))
  .handler(async ({ data, context }) => {
    const email = context.registeredUser.email?.toLowerCase();
    if (!email) throw new Error("A verified email address is required.");

    const { data: ticket, error } = await context.supabase
      .from("client_support_tickets")
      .insert({
        user_id: context.userId,
        client_email: email,
        subject: data.subject,
        category: data.category,
        reference: data.reference,
        message: data.message,
      })
      .select("id")
      .single();

    if (error || !ticket) throw new Error("Your request could not be sent. Please try again.");
    return { id: ticket.id };
  });
