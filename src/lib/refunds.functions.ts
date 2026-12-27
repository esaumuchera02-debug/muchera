import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function requireAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !data) throw new Error("Only Muchera administrators can manage refunds and credit notes.");
}

export const listAdminRefundData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({}).parse(input))
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const [refunds, print, project, sale, offer, paypal, notes, events] = await Promise.all([
      db.from("payment_refunds").select("*").order("requested_at", { ascending: false }).limit(200),
      db.from("print_order_payments").select("id,amount,paid_at,mpesa_receipt,payment_method,order_id").eq("status", "paid").order("paid_at", { ascending: false }).limit(100),
      db.from("project_payments").select("id,amount,paid_at,mpesa_receipt,payment_method,project_id,quote_id,payment_type").eq("status", "paid").order("paid_at", { ascending: false }).limit(100),
      db.from("custom_offer_sale_payments").select("id,amount,paid_at,mpesa_receipt,sale_id").eq("status", "paid").order("paid_at", { ascending: false }).limit(100),
      db.from("custom_offer_payments").select("id,amount,paid_at,mpesa_receipt,offer_id").eq("status", "paid").order("paid_at", { ascending: false }).limit(100),
      db.from("paypal_payment_sessions").select("id,amount_kes,paid_at,paypal_capture_id,flow_type").eq("status", "completed").order("paid_at", { ascending: false }).limit(100),
      db.from("credit_notes").select("*").order("issued_at", { ascending: false }).limit(200),
      db.from("payment_refund_events").select("*").order("created_at", { ascending: true }).limit(1000),
    ]);
    for (const result of [refunds, print, project, sale, offer, paypal, notes, events]) if (result.error) throw new Error("Refund and payment records could not be loaded.");
    const payments = [
      ...(print.data ?? []).map((r: any) => ({ ledger: "print", id: r.id, amount: Number(r.amount), reference: r.order_id, paidAt: r.paid_at, providerReference: r.mpesa_receipt, method: r.payment_method ?? "mpesa" })),
      ...(project.data ?? []).map((r: any) => ({ ledger: "project", id: r.id, amount: Number(r.amount), reference: r.project_id, paidAt: r.paid_at, providerReference: r.mpesa_receipt, method: r.payment_method ?? "mpesa", detail: r.payment_type })),
      ...(sale.data ?? []).map((r: any) => ({ ledger: "sale", id: r.id, amount: Number(r.amount), reference: r.sale_id, paidAt: r.paid_at, providerReference: r.mpesa_receipt, method: "mpesa" })),
      ...(offer.data ?? []).map((r: any) => ({ ledger: "offer", id: r.id, amount: Number(r.amount), reference: r.offer_id, paidAt: r.paid_at, providerReference: r.mpesa_receipt, method: "mpesa" })),
      ...(paypal.data ?? []).map((r: any) => ({ ledger: "paypal", id: r.id, amount: Number(r.amount_kes), reference: r.paypal_capture_id || r.id, paidAt: r.paid_at, providerReference: r.paypal_capture_id, method: "paypal", detail: r.flow_type })),
    ];
    return { refunds: refunds.data ?? [], payments, creditNotes: notes.data ?? [], events: events.data ?? [] };
  });

const createSchema = z.object({
  ledger: z.enum(["print", "project", "sale", "offer", "paypal"]),
  paymentId: z.string().uuid(),
  amount: z.number().positive().max(100000000),
  reason: z.string().trim().min(5).max(1000),
  method: z.enum(["mpesa", "bank_transfer", "cash", "paypal", "direct_till"]),
  note: z.string().trim().max(1000).optional(),
});
export const createAdminRefundRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createSchema.parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: id, error } = await (supabaseAdmin as any).rpc("admin_create_payment_refund", {
      p_ledger: data.ledger, p_payment_id: data.paymentId, p_amount: data.amount,
      p_reason: data.reason, p_method: data.method, p_requested_by: context.userId,
      p_internal_note: data.note ?? null,
    });
    if (error || !id) throw new Error(error?.message || "Refund request could not be recorded.");
    return { id };
  });

const updateSchema = z.object({
  refundId: z.string().uuid(),
  status: z.enum(["approved", "processing", "succeeded", "failed", "rejected"]),
  externalReference: z.string().trim().max(160).optional(),
  note: z.string().trim().max(1000).optional(),
  issueCreditNote: z.boolean().default(false),
});
export const updateAdminRefundRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => updateSchema.parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await (supabaseAdmin as any).rpc("admin_update_payment_refund", {
      p_refund_id: data.refundId, p_status: data.status,
      p_external_reference: data.externalReference ?? null, p_note: data.note ?? null,
      p_actor: context.userId, p_issue_credit_note: data.issueCreditNote,
    });
    if (error) throw new Error(error.message || "Refund status could not be updated.");
    return result;
  });
