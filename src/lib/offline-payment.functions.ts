import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const schema = z.discriminatedUnion("ledger", [
  z.object({
    ledger: z.literal("print"),
    orderId: z.string().uuid(),
    method: z.enum(["cash", "bank_transfer", "direct_till"]),
    reference: z.string().trim().max(160).optional(),
    notes: z.string().trim().max(1000).optional(),
  }),
  z.object({
    ledger: z.literal("project"),
    quoteId: z.string().uuid(),
    paymentType: z.enum(["deposit", "full", "balance"]),
    method: z.enum(["cash", "bank_transfer", "direct_till"]),
    reference: z.string().trim().max(160).optional(),
    notes: z.string().trim().max(1000).optional(),
  }),
]);

const validatedSchema = schema.superRefine((value, ctx) => {
  if (value.method !== "cash" && !value.reference?.trim()) {
    ctx.addIssue({ code: "custom", path: ["reference"], message: "Enter the bank or till transaction reference." });
  }
});

export const recordOfflinePaymentAsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => validatedSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Only Muchera administrators can record offline payments.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const result = data.ledger === "print"
      ? await db.rpc("record_offline_print_order_payment", {
          p_order_id: data.orderId,
          p_method: data.method,
          p_reference: data.reference || null,
          p_notes: data.notes || null,
          p_recorded_by: context.userId,
        })
      : await db.rpc("record_offline_project_payment", {
          p_quote_id: data.quoteId,
          p_payment_type: data.paymentType,
          p_method: data.method,
          p_reference: data.reference || null,
          p_notes: data.notes || null,
          p_recorded_by: context.userId,
        });

    if (result.error) {
      const message = result.error.message || "Offline payment could not be recorded.";
      throw new Error(message.includes("pending") || message.includes("already paid") || message.includes("already") || message.includes("accepted") ? message : "Offline payment could not be recorded. " + message);
    }
    if (!result.data?.success) throw new Error("The payment record was not confirmed by the database.");
    return result.data as { success: true; payment_id: string; amount: number; paid_at: string; order_id?: string; project_id?: string; quote_id?: string; payment_type?: string };
  });
