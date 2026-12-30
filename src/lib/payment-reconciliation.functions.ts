import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({ ledger: z.enum(["print", "project", "sale", "offer"]), paymentId: z.string().uuid() });

export const reconcilePaymentAsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Only Muchera administrators can reconcile payments.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const table = data.ledger === "print"
      ? "print_order_payments"
      : data.ledger === "project"
        ? "project_payments"
        : data.ledger === "sale"
          ? "custom_offer_sale_payments"
          : "custom_offer_payments";
    const { data: payment, error } = await db.from(table)
      .select("id,status,checkout_request_id,created_at")
      .eq("id", data.paymentId)
      .maybeSingle();
    if (error || !payment) throw new Error("Payment attempt could not be found.");
    if (payment.status !== "pending" && payment.status !== "paid") return { checked: false, status: payment.status };
    if (!payment.checkout_request_id) throw new Error("This payment has no Safaricom checkout reference; it needs manual investigation.");

    const { reconcilePayment } = await import("@/lib/mpesa.server");
    await reconcilePayment(data.ledger, data.paymentId);
    const { data: refreshed, error: refreshError } = await db.from(table)
      .select("status,result_description,mpesa_receipt,paid_at")
      .eq("id", data.paymentId)
      .maybeSingle();
    if (refreshError || !refreshed) throw new Error("Payment was checked, but its updated status could not be loaded.");
    return { checked: true, status: refreshed.status, description: refreshed.result_description, receipt: refreshed.mpesa_receipt, paidAt: refreshed.paid_at };
  });
