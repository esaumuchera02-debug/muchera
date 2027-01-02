import { assertPhonePromptAllowance } from "./payment-prompt-limit.server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { kenyanPhoneSchema } from "./project-schemas";
import { isUniqueConstraintViolation } from "@/lib/payment-uniqueness";

const saleSchema = z.object({
  clientName: z.string().trim().max(120).optional(),
  clientPhone: z.string().trim().max(16).optional(),
  clientEmail: z.string().trim().email("Enter a valid client email address.").max(254),
  items: z.array(z.object({
    description: z.string().trim().min(1).max(250),
    quantity: z.number().int().min(1).max(10000),
    unitPrice: z.number().int().min(0).max(250000),
  })).min(1).max(50),
  discountKes: z.number().int().min(0).max(250000).default(0),
  paymentMethod: z.enum(["mpesa", "cash", "direct_till"]),
  tillReference: z.string().trim().max(40).optional(),
  mpesaPhone: z.string().trim().max(16).optional(),
}).superRefine((value, ctx) => {
  if (value.items.some(item => item.unitPrice < 1)) ctx.addIssue({ code: "custom", path: ["items"], message: "Every service must have a unit price greater than zero." });
  const subtotal = value.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  if (!Number.isSafeInteger(subtotal) || subtotal < 1 || subtotal > 250000) ctx.addIssue({ code: "custom", path: ["items"], message: "The subtotal must be between KES 1 and KES 250,000." });
  if (value.discountKes >= subtotal && value.discountKes > 0) ctx.addIssue({ code: "custom", path: ["discountKes"], message: "Discount must be less than the subtotal." });
  if (value.paymentMethod === "mpesa" && !value.mpesaPhone) ctx.addIssue({ code: "custom", path: ["mpesaPhone"], message: "Enter the M-PESA phone number." });
  if (value.paymentMethod === "direct_till" && (!value.tillReference || value.tillReference.trim().length < 4)) ctx.addIssue({ code: "custom", path: ["tillReference"], message: "Enter the M-PESA transaction code." });
});

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !data) throw new Error("Studio admin access required.");
}

export const createCustomOfferSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => saleSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const subtotal = data.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const amountKes = subtotal - data.discountKes;
    if (!Number.isSafeInteger(amountKes) || amountKes < 1) throw new Error("The amount to collect must be at least KES 1.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const paidImmediately = data.paymentMethod !== "mpesa";
    const phone = data.paymentMethod === "mpesa" ? kenyanPhoneSchema.parse(data.mpesaPhone) : (data.clientPhone ? kenyanPhoneSchema.parse(data.clientPhone) : null);
    if (data.paymentMethod === "mpesa") {
      const { data: pending, error } = await db.from("custom_offer_sales").select("id").eq("client_phone", phone).eq("payment_method", "mpesa").gte("created_at", new Date(Date.now() - 60_000).toISOString()).limit(1);
      if (error) throw new Error("Could not check for an existing payment prompt.");
      if (pending?.length) throw new Error("An M-PESA attempt was made for this number recently. Wait one minute before trying again.");
      await assertPhonePromptAllowance(db, phone!);
    }
    const offerNumber = "MO-CO-" + new Date().toISOString().slice(2,10).replace(/-/g,"") + "-" + crypto.randomUUID().slice(0,6).toUpperCase();
    const serviceDescription = data.items.map(item => item.description + " (x" + item.quantity + ")").join("; ");
    const { data: sale, error: saleError } = await db.from("custom_offer_sales").insert({
      offer_number: offerNumber, client_name: data.clientName?.trim() || "Client", client_phone: phone, client_email: data.clientEmail.trim().toLowerCase(),
      service_description: serviceDescription, line_items: data.items, subtotal, discount: data.discountKes,
      amount_kes: amountKes, payment_method: data.paymentMethod,
      payment_reference: data.paymentMethod === "direct_till" ? data.tillReference!.trim().toUpperCase() : null,
      status: paidImmediately ? "paid" : "pending_payment", created_by: context.userId,
      paid_at: paidImmediately ? new Date().toISOString() : null,
    }).select("id,offer_number").single();
    if (saleError || !sale) throw new Error("Could not save the custom offer sale: " + (saleError?.message || "No sale record was returned. Apply the latest Custom Offers database migrations and try again."));
    if (paidImmediately) {
      const { data: paidSale } = await db.from("custom_offer_sales").select("*").eq("id", sale.id).single();
      const { sendCustomOfferReceiptEmail } = await import("./custom-offer-receipt.server");
      await sendCustomOfferReceiptEmail(paidSale || { id: sale.id, client_email: data.clientEmail, client_name: data.clientName, offer_number: offerNumber, line_items: data.items, subtotal, discount: data.discountKes, amount_kes: amountKes, payment_method: data.paymentMethod, paid_at: new Date().toISOString() });
      return { saleId: sale.id, offerNumber, amountKes, status: "paid" as const };
    }
    const { data: payment, error: paymentError } = await db.from("custom_offer_sale_payments").insert({
      sale_id: sale.id, phone, amount: amountKes, status: "pending",
    }).select("id").single();
    if (paymentError || !payment) {
      await db.from("custom_offer_sales").update({ status: "payment_failed" }).eq("id", sale.id);
      if (isUniqueConstraintViolation(paymentError)) throw new Error("An M-PESA prompt is already pending for this phone. Check its status before retrying.");
      throw new Error("Could not prepare the M-PESA payment: " + (paymentError?.message || "Payment ledger row was not created."));
    }
    try {
      const { sendStkPush } = await import("./mpesa.server");
      const result = await sendStkPush({ phone: phone!, amount: amountKes, accountReference: offerNumber, description: "Muchera custom offer" });
      const { error: trackingError } = await db.from("custom_offer_sale_payments").update({
        merchant_request_id: result.MerchantRequestID, checkout_request_id: result.CheckoutRequestID, updated_at: new Date().toISOString(),
      }).eq("id", payment.id);
      if (trackingError) throw new Error("Safaricom accepted the STK request, but Muchera could not save its tracking IDs: " + trackingError.message + ". Do not resend until you check the payment ledger.");
      return { saleId: sale.id, offerNumber, amountKes, status: "pending" as const };
    } catch (error) {
      await db.from("custom_offer_sale_payments").update({ status: "failed", result_description: error instanceof Error ? error.message : "STK request failed", updated_at: new Date().toISOString() }).eq("id", payment.id);
      await db.from("custom_offer_sales").update({ status: "payment_failed", updated_at: new Date().toISOString() }).eq("id", sale.id);
      throw error;
    }
  });

export const getCustomOfferSaleStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ saleId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: openPayment } = await db.from("custom_offer_sale_payments").select("id").eq("sale_id", data.saleId).eq("status", "pending").maybeSingle();
    if (openPayment) {
      const { reconcilePayment } = await import("./mpesa.server");
      await reconcilePayment("sale", openPayment.id);
    }
    const { data: sale, error } = await db.from("custom_offer_sales").select("*").eq("id", data.saleId).maybeSingle();
    if (error || !sale) throw new Error("Custom offer sale not found.");
    const { data: payments } = await db.from("custom_offer_sale_payments").select("status,mpesa_receipt,phone,amount,paid_at,result_code,result_description").eq("sale_id", sale.id).order("created_at", { ascending: false }).limit(1);
    return { ...sale, payment: payments?.[0] ?? null, paid: sale.status === "paid" };
  });
