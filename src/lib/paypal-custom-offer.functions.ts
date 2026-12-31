import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isOfferPayable } from "./custom-offer-eligibility";

async function hashToken(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/);
async function getDb() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

/** Creates a locked KES/USD PayPal session for a public custom-offer link. */
export const createPayPalCustomOfferCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    token: tokenSchema,
    amountKes: z.number().int().positive().max(100000000),
  }).parse(input))
  .handler(async ({ data }) => {
    const db = await getDb();
    const hash = await hashToken(data.token);
    const { data: offer, error } = await db.from("custom_offers")
      .select("id,offer_number,client_name,client_email,total_amount,status,expires_at")
      .eq("access_token_hash", hash).maybeSingle();
    if (error || !offer || !["accepted", "partially_paid"].includes(offer.status)) {
      throw new Error("Accept this offer before making a payment.");
    }
    if (offer.expires_at && new Date(offer.expires_at).getTime() <= Date.now()) {
      throw new Error("This offer has expired. Contact the studio.");
    }

    const [{ data: mpesaRows, error: mpesaError }, { data: paypalRows, error: paypalError }, { data: pending, error: pendingError }] = await Promise.all([
      db.from("custom_offer_payments").select("amount").eq("offer_id", offer.id).eq("status", "paid"),
      db.from("paypal_payment_sessions").select("amount_kes").eq("custom_offer_id", offer.id).eq("status", "completed"),
      db.from("paypal_payment_sessions").select("id").eq("custom_offer_id", offer.id).in("status", ["created", "approved"]).gt("expires_at", new Date().toISOString()).limit(1),
    ]);
    if (mpesaError || paypalError || pendingError) throw new Error("We could not verify the offer balance. Please try again.");
    if (pending?.length) throw new Error("A PayPal checkout is already open for this offer. Complete it or wait for it to expire.");
    const paidKes = [...(mpesaRows ?? []).map((row: any) => Number(row.amount)), ...(paypalRows ?? []).map((row: any) => Number(row.amount_kes))]
      .reduce((sum, value) => sum + value, 0);
    const balance = Number(offer.total_amount) - paidKes;
    if (!Number.isSafeInteger(balance) || balance < 1 || data.amountKes > balance) {
      throw new Error("Payment must be within the outstanding balance of KES " + Math.max(0, balance).toLocaleString("en-KE") + ".");
    }

    const { getKesUsdRate, convertKesToUsd, createPayPalOrder } = await import("@/lib/paypal.server");
    const rate = await getKesUsdRate();
    const amountUsd = convertKesToUsd(data.amountKes, rate.usdPerKes);
    const sessionId = crypto.randomUUID();
    const idempotencyKey = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const { error: insertError } = await db.from("paypal_payment_sessions").insert({
      id: sessionId,
      flow_type: "custom_offer",
      custom_offer_id: offer.id,
      customer_email: offer.client_email,
      amount_kes: data.amountKes,
      exchange_rate: rate.usdPerKes,
      amount_usd: amountUsd,
      idempotency_key: idempotencyKey,
      expires_at: expiresAt,
      metadata: { offer_number: offer.offer_number, rate_source: rate.source, rate_observed_at: rate.observedAt },
    });
    if (insertError) throw new Error("Could not create a secure PayPal checkout session.");

    try {
      const origin = "https://muchera.co.ke";
      const order = await createPayPalOrder({
        sessionId,
        amountUsd,
        description: "Muchera offer " + offer.offer_number,
        returnUrl: origin + "/offer/" + data.token + "?paypal=return&session=" + sessionId,
        cancelUrl: origin + "/offer/" + data.token + "?paypal=cancel&session=" + sessionId,
      });
      const approvalUrl = order.links?.find(link => link.rel === "approve" || link.rel === "payer-action")?.href;
      if (!order.id || !approvalUrl) throw new Error("PayPal did not return a buyer approval link.");
      const { error: updateError } = await db.from("paypal_payment_sessions")
        .update({ paypal_order_id: order.id, updated_at: new Date().toISOString() })
        .eq("id", sessionId).eq("status", "created");
      if (updateError) throw new Error("Could not save the PayPal order reference.");
      return { sessionId, approvalUrl, amountKes: data.amountKes, amountUsd, exchangeRate: rate.usdPerKes };
    } catch (error) {
      await db.from("paypal_payment_sessions").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", sessionId).eq("status", "created");
      throw error instanceof Error ? error : new Error("Could not start PayPal checkout.");
    }
  });

/** Captures only the order attached to this unexpired, token-authorized session. */
export const capturePayPalCustomOfferCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ token: tokenSchema, sessionId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const db = await getDb();
    const hash = await hashToken(data.token);
    const { data: offer, error: offerError } = await db.from("custom_offers")
      .select("id,total_amount,status,expires_at,client_name,client_email,offer_number")
      .eq("access_token_hash", hash).maybeSingle();
    if (offerError || !offer) throw new Error("This offer link is invalid or unavailable.");
    const { data: session, error: sessionError } = await db.from("paypal_payment_sessions")
      .select("*").eq("id", data.sessionId).eq("flow_type", "custom_offer").eq("custom_offer_id", offer.id).maybeSingle();
    if (sessionError || !session) throw new Error("PayPal checkout session not found.");
    if (session.status === "completed") return { completed: true, amountKes: Number(session.amount_kes) };
    if (session.status !== "created" && session.status !== "approved") throw new Error("This PayPal checkout is no longer active.");
    if (!session.paypal_order_id) throw new Error("PayPal order reference is missing.");

    // Local expiry is only a reminder. Ask PayPal before releasing the reservation.
    const { getPayPalOrder, capturePayPalOrder } = await import("@/lib/paypal.server");
    let providerOrder: any;
    try {
      providerOrder = await getPayPalOrder(session.paypal_order_id);
    } catch {
      throw new Error("PayPal's current status could not be verified. This checkout remains reserved; do not pay again.");
    }
    if (providerOrder.status === "VOIDED") {
      const { error: expireError } = await db.from("paypal_payment_sessions")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", session.id).in("status", ["created", "approved"]);
      if (expireError) throw new Error("PayPal voided the checkout, but Muchera could not release its reservation. Check again.");
      throw new Error("PayPal confirms this checkout was voided. You can safely start a new payment.");
    }
    if (providerOrder.status !== "COMPLETED" && providerOrder.status !== "APPROVED") {
      throw new Error("PayPal still shows this checkout as active. Complete it or check again later; do not start another payment.");
    }
    // APPROVED means no money has moved yet, so an expired or closed offer must not be charged.
    if (providerOrder.status === "APPROVED" && !isOfferPayable(offer)) {
      await db.from("paypal_payment_sessions")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", session.id).in("status", ["created", "approved"]);
      throw new Error("This offer is no longer open for payment, so you have not been charged. Contact the studio.");
    }
    const capture = providerOrder.status === "COMPLETED" ? providerOrder : await capturePayPalOrder(session.paypal_order_id);
    const purchase = capture.purchase_units?.[0];
    const captureInfo = purchase?.payments?.captures?.[0];
    if (capture.status !== "COMPLETED" || !captureInfo || captureInfo.status !== "COMPLETED" ||
        captureInfo.amount?.currency_code !== "USD" || captureInfo.amount?.value !== Number(session.amount_usd).toFixed(2) ||
        purchase?.reference_id !== session.id) {
      throw new Error("PayPal did not confirm the exact amount for this checkout. The payment has not been marked as paid.");
    }

    const now = new Date().toISOString();
    const { data: updated, error: updateError } = await db.from("paypal_payment_sessions").update({
      status: "completed",
      paypal_capture_id: captureInfo.id,
      paypal_payer_id: capture.payer?.payer_id ?? null,
      paypal_payer_email: capture.payer?.email_address ?? null,
      paid_at: now,
      updated_at: now,
    }).eq("id", session.id).in("status", ["created", "approved"]).select("id").maybeSingle();
    if (updateError) throw new Error("PayPal confirmed payment, but the Muchera payment record needs reconciliation.");
    if (!updated) {
      const { data: latest } = await db.from("paypal_payment_sessions").select("status").eq("id", session.id).maybeSingle();
      if (latest?.status !== "completed") throw new Error("Payment is awaiting reconciliation. Do not pay again; contact the studio.");
    }

    const [{ data: mpesaRows }, { data: paypalRows }] = await Promise.all([
      db.from("custom_offer_payments").select("amount").eq("offer_id", offer.id).eq("status", "paid"),
      db.from("paypal_payment_sessions").select("amount_kes").eq("custom_offer_id", offer.id).eq("status", "completed"),
    ]);
    const totalPaid = [...(mpesaRows ?? []).map((row: any) => Number(row.amount)), ...(paypalRows ?? []).map((row: any) => Number(row.amount_kes))]
      .reduce((sum, value) => sum + value, 0);
    const nextStatus = totalPaid >= Number(offer.total_amount) ? "paid" : "partially_paid";
    const { error: offerUpdateError } = await db.from("custom_offers")
      .update({ status: nextStatus, updated_at: now }).eq("id", offer.id).in("status", ["accepted", "partially_paid", "paid"]);
    if (offerUpdateError) throw new Error("Payment was captured and recorded; offer balance status requires reconciliation.");
    return { completed: true, amountKes: Number(session.amount_kes), amountUsd: session.amount_usd };
  });
