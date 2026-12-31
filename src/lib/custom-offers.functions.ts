import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertPhonePromptAllowance } from "./payment-prompt-limit.server";
import { kenyanPhoneSchema } from "./project-schemas";
import { isUniqueConstraintViolation } from "@/lib/payment-uniqueness";

const lineItemSchema = z.object({
  description: z.string().trim().min(1).max(180),
  quantity: z.number().int().min(1).max(10000),
  unitPrice: z.number().int().min(0).max(100000000),
});
const createSchema = z.object({
  clientName: z.string().trim().min(2).max(120),
  clientEmail: z.string().email().max(254),
  clientPhone: kenyanPhoneSchema,
  title: z.string().trim().min(3).max(160),
  description: z.string().max(3000).optional(),
  items: z.array(lineItemSchema).min(1).max(30),
  discount: z.number().int().min(0).max(100000000).default(0),
  depositAmount: z.number().int().min(0).max(100000000).default(0),
  notes: z.string().max(3000).optional(),
  terms: z.string().max(3000).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

async function tokenHash(token: string) {
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

export const createCustomOffer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Studio admin access required.");
    const subtotal = data.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const total = subtotal - data.discount;
    if (!Number.isSafeInteger(subtotal) || total <= 0 || data.discount > subtotal || data.depositAmount > total) throw new Error("Check the offer totals and deposit amount.");
    const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
    const token = Array.from(tokenBytes, value => value.toString(16).padStart(2, "0")).join("");
    const hash = await tokenHash(token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: offer, error } = await db.from("custom_offers").insert({
      offer_number: "MO-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + crypto.randomUUID().slice(0, 6).toUpperCase(),
      access_token_hash: hash,
      client_name: data.clientName,
      client_email: data.clientEmail,
      client_phone: data.clientPhone,
      title: data.title,
      description: data.description || null,
      line_items: data.items.map(item => ({ ...item, lineTotal: item.quantity * item.unitPrice })),
      subtotal, discount: data.discount, total_amount: total, deposit_amount: data.depositAmount,
      notes: data.notes || null, terms: data.terms || null, expires_at: data.expiresAt || null,
      status: "sent", created_by: context.userId,
    }).select("id,offer_number").single();
    if (error || !offer) throw new Error("The custom offer could not be saved.");
    const url = "https://muchera.co.ke/offer/" + token;
    try {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      await sendTemplateEmail("project-update", data.clientEmail, {
        idempotencyKey: "custom-offer-created:" + offer.id,
        templateData: { name: data.clientName, title: data.title, reference: offer.offer_number, status: "Your custom offer is ready", note: "Review your offer, accept it and pay securely using M-PESA: " + url, projectUrl: url, updatedAt: new Date().toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT" },
      });
    } catch (emailError) { console.error("[CUSTOM OFFER EMAIL] Could not send offer.", { errorType: emailError instanceof Error ? emailError.name : "unknown" }); }
    return { id: offer.id, offerNumber: offer.offer_number, url };
  });

export const getPublicCustomOffer = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const hash = await tokenHash(data.token);
    const { data: offer, error } = await db.from("custom_offers")
      .select("id,offer_number,client_name,title,description,line_items,subtotal,discount,total_amount,deposit_amount,notes,terms,status,expires_at,created_at")
      .eq("access_token_hash", hash).maybeSingle();
    if (error || !offer) throw new Error("This offer link is invalid or no longer available.");
    if (offer.status === "expired" || (offer.expires_at && new Date(offer.expires_at).getTime() <= Date.now())) {
      throw new Error("This offer link is invalid or no longer available.");
    }
    const [{ data: mpesaPayments, error: mpesaError }, { data: paypalPayments, error: paypalError }] = await Promise.all([
      db.from("custom_offer_payments").select("amount,status,mpesa_receipt,paid_at").eq("offer_id", offer.id).eq("status", "paid"),
      db.from("paypal_payment_sessions").select("amount_kes,paid_at").eq("custom_offer_id", offer.id).eq("status", "completed"),
    ]);
    if (mpesaError || paypalError) throw new Error("Could not load the confirmed payment history.");
    const payments = [
      ...(mpesaPayments ?? []).map((row: any) => ({ amount: Number(row.amount), mpesa_receipt: row.mpesa_receipt, paid_at: row.paid_at, method: "M-PESA" })),
      ...(paypalPayments ?? []).map((row: any) => ({ amount: Number(row.amount_kes), mpesa_receipt: null, paid_at: row.paid_at, method: "PayPal" })),
    ].sort((a, b) => new Date(a.paid_at || 0).getTime() - new Date(b.paid_at || 0).getTime());
    const paid = payments.reduce((sum: number, row: any) => sum + Number(row.amount), 0);
    return { ...offer, payments, paidAmount: paid, balance: Math.max(0, Number(offer.total_amount) - paid) };
  });

export const respondToCustomOffer = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), response: z.enum(["accepted", "declined"]) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const hash = await tokenHash(data.token);
    const { data: offer, error } = await db.from("custom_offers").select("id,status,expires_at").eq("access_token_hash", hash).maybeSingle();
    if (error || !offer || offer.status !== "sent") throw new Error("This offer can no longer be responded to.");
    if (offer.expires_at && new Date(offer.expires_at).getTime() <= Date.now()) throw new Error("This offer link is invalid or no longer available.");
    const { error: updateError } = await db.from("custom_offers").update({ status: data.response, accepted_at: data.response === "accepted" ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id", offer.id).eq("status", "sent");
    if (updateError) throw new Error("Your response could not be saved. Please try again.");
    return { status: data.response };
  });

export const requestCustomOfferPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), amount: z.number().int().positive().max(100000000) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const hash = await tokenHash(data.token);
    const { data: offer, error } = await db.from("custom_offers").select("id,offer_number,total_amount,status,expires_at,client_phone").eq("access_token_hash", hash).maybeSingle();
    if (error || !offer || !["accepted", "partially_paid"].includes(offer.status)) throw new Error("Accept this offer before making a payment.");
    const phone = kenyanPhoneSchema.parse(offer.client_phone);
    if (offer.expires_at && new Date(offer.expires_at).getTime() <= Date.now()) throw new Error("This offer link is invalid or no longer available.");
    const { data: paidRows, error: paidRowsError } = await db.from("custom_offer_payments").select("amount").eq("offer_id", offer.id).eq("status", "paid");
    if (paidRowsError) throw new Error("We could not verify the payments already received. Please try again.");
    const paid = (paidRows ?? []).reduce((sum: number, row: any) => sum + Number(row.amount), 0);
    const totalAmount = Number(offer.total_amount);
    const balance = totalAmount - paid;
    if (!Number.isSafeInteger(totalAmount) || !Number.isSafeInteger(paid) || !Number.isSafeInteger(balance) || balance < 1) throw new Error("This offer has no valid outstanding balance.");
    if (!Number.isSafeInteger(data.amount) || data.amount < 1 || data.amount > balance) throw new Error("Payment cannot exceed the remaining balance of KES " + balance.toLocaleString("en-KE") + ".");
    const { data: pending, error: pendingError } = await db.from("custom_offer_payments").select("id").eq("offer_id", offer.id).eq("status", "pending").maybeSingle();
    if (pendingError) throw new Error("We could not check for an existing payment prompt. Please try again.");
    if (pending) throw new Error("A payment prompt is already pending. Complete it before requesting another.");
    const { data: recentAttempt, error: recentAttemptError } = await db.from("custom_offer_payments").select("created_at").eq("offer_id", offer.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (recentAttemptError) throw new Error("We could not verify the last payment attempt. Please try again.");
    if (recentAttempt?.created_at && Date.now() - new Date(recentAttempt.created_at).getTime() < 60_000) throw new Error("Please wait one minute before requesting another payment prompt for this offer.");
    await assertPhonePromptAllowance(db, phone);
    const { data: payment, error: insertError } = await db.from("custom_offer_payments").insert({ offer_id: offer.id, amount: data.amount, phone, status: "pending" }).select("id").single();
    if (insertError || !payment) {
      if (isUniqueConstraintViolation(insertError)) throw new Error("A payment prompt is already pending for this offer. Complete it before requesting another.");
      throw new Error("Could not create the payment attempt.");
    }
    try {
      const { sendStkPush } = await import("./mpesa.server");
      const result = await sendStkPush({ phone, amount: data.amount, accountReference: offer.offer_number, description: "Muchera offer payment" });
      const { error: updateError } = await db.from("custom_offer_payments").update({ merchant_request_id: result.MerchantRequestID, checkout_request_id: result.CheckoutRequestID, updated_at: new Date().toISOString() }).eq("id", payment.id);
      if (updateError) throw new Error("STK was sent but its tracking record could not be saved. Contact the studio before retrying.");
      return { requested: true, amount: data.amount };
    } catch (error) {
      await db.from("custom_offer_payments").update({ result_description: error instanceof Error ? error.message : "STK result uncertain; reconcile before retrying.", updated_at: new Date().toISOString() }).eq("id", payment.id);
      throw error;
    }
  });
