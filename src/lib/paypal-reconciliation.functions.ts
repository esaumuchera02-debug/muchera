import { isOfferPayable } from "./custom-offer-eligibility";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const schema = z.object({ sessionId: z.string().uuid() });
const dbTable = (db: any, table: string) => db.from(table);

export const reconcilePayPalSessionAsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => schema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Only Muchera administrators can reconcile PayPal sessions.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: session, error } = await db.from("paypal_payment_sessions")
      .select("*").eq("id", data.sessionId).maybeSingle();
    if (error || !session) throw new Error("PayPal checkout session could not be found.");
    if (["expired", "failed", "cancelled"].includes(session.status)) {
      return { checked: false, status: session.status, flowType: session.flow_type };
    }
    if (!session.paypal_order_id) throw new Error("This PayPal session has no provider order reference yet.");

    const { getPayPalOrder, capturePayPalOrder } = await import("@/lib/paypal.server");
    let order: any;
    try {
      order = await getPayPalOrder(session.paypal_order_id);
    } catch {
      throw new Error("PayPal could not be reached. The checkout remains reserved; do not record another payment.");
    }

    if (order.status === "VOIDED") {
      const { error: updateError } = await db.from("paypal_payment_sessions")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", session.id).in("status", ["created", "approved"]);
      if (updateError) throw new Error("PayPal confirms the order is voided, but its local reservation could not be released.");
      return { checked: true, status: "expired", flowType: session.flow_type };
    }
    if (order.status !== "COMPLETED" && order.status !== "APPROVED") {
      return { checked: true, status: session.status, providerStatus: order.status, flowType: session.flow_type };
    }

    if (order.status === "APPROVED" && session.flow_type === "custom_offer") {
      const { data: offer, error: offerError } = await db.from("custom_offers")
        .select("status,expires_at").eq("id", session.custom_offer_id).maybeSingle();
      if (offerError || !offer) throw new Error("The custom offer could not be checked. Nothing was charged.");
      if (!isOfferPayable(offer)) {
        const { error: expireError } = await db.from("paypal_payment_sessions")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", session.id).in("status", ["created", "approved"]);
        if (expireError) throw new Error("The offer is closed, but its reservation could not be released.");
        return { checked: true, status: "expired", flowType: session.flow_type };
      }
    }

    let capture = order;
    if (order.status === "APPROVED") {
      try {
        capture = await capturePayPalOrder(session.paypal_order_id);
      } catch {
        // A capture request can time out after PayPal has completed it. Re-fetch before deciding.
        try { capture = await getPayPalOrder(session.paypal_order_id); }
        catch { throw new Error("PayPal capture status is uncertain. The reservation remains active; do not retry payment."); }
      }
    }
    const purchase = capture.purchase_units?.find((unit: any) => unit.reference_id === session.id);
    const captureInfo = purchase?.payments?.captures?.find((item: any) => item.status === "COMPLETED");
    if (capture.status !== "COMPLETED" || !captureInfo ||
        captureInfo.amount?.currency_code !== "USD" ||
        captureInfo.amount?.value !== Number(session.amount_usd).toFixed(2) ||
        !captureInfo.id || purchase?.reference_id !== session.id) {
      throw new Error("PayPal has not confirmed the exact amount and checkout reference. No payment was marked as paid.");
    }

    const now = new Date().toISOString();
    if (session.flow_type === "print_order") {
      const { error: settleError } = await db.rpc("settle_paypal_print_order", {
        p_session_id: session.id,
        p_capture_id: captureInfo.id,
        p_amount_usd: Number(captureInfo.amount.value),
      });
      if (settleError) throw new Error("PayPal confirmed payment, but the print-order ledger needs reconciliation.");
    } else {
      const { error: sessionUpdateError } = await db.from("paypal_payment_sessions").update({
        status: "completed",
        paypal_capture_id: captureInfo.id,
        paypal_payer_id: capture.payer?.payer_id ?? null,
        paypal_payer_email: capture.payer?.email_address ?? null,
        paid_at: now,
        updated_at: now,
      }).eq("id", session.id).in("status", ["created", "approved"]);
      if (sessionUpdateError) throw new Error("PayPal confirmed payment, but its session could not be settled.");

      if (session.flow_type === "project_invoice") {
        const paymentId = session.metadata?.project_payment_id;
        if (typeof paymentId !== "string") throw new Error("The project invoice ledger reference is missing.");
        const { error: paymentError } = await db.from("project_payments").update({
          status: "paid",
          paid_at: now,
          updated_at: now,
          result_description: "PayPal capture verified by studio reconciliation.",
        }).eq("id", paymentId).eq("paypal_session_id", session.id).in("status", ["pending", "paid"]);
        if (paymentError) throw new Error("PayPal confirmed payment, but the project invoice ledger needs reconciliation.");
      }

      if (session.flow_type === "custom_offer" && session.custom_offer_id) {
        const [{ data: offer, error: offerError }, { data: mpesaRows, error: mpesaError }, { data: paypalRows, error: paypalError }] = await Promise.all([
          db.from("custom_offers").select("id,total_amount,status").eq("id", session.custom_offer_id).maybeSingle(),
          db.from("custom_offer_payments").select("amount").eq("offer_id", session.custom_offer_id).eq("status", "paid"),
          db.from("paypal_payment_sessions").select("amount_kes").eq("custom_offer_id", session.custom_offer_id).eq("status", "completed"),
        ]);
        if (offerError || mpesaError || paypalError || !offer) throw new Error("PayPal is recorded, but the custom-offer balance needs reconciliation.");
        const totalPaid = [...(mpesaRows ?? []).map((row: any) => Number(row.amount)), ...(paypalRows ?? []).map((row: any) => Number(row.amount_kes))]
          .reduce((sum, value) => sum + value, 0);
        const { error: offerUpdateError } = await db.from("custom_offers")
          .update({ status: totalPaid >= Number(offer.total_amount) ? "paid" : "partially_paid", updated_at: now })
          .eq("id", offer.id).in("status", ["accepted", "partially_paid", "paid"]);
        if (offerUpdateError) throw new Error("PayPal is recorded, but the custom-offer status needs reconciliation.");
      }
    }

    const { data: refreshed, error: refreshError } = await db.from("paypal_payment_sessions")
      .select("status").eq("id", session.id).maybeSingle();
    if (refreshError || !refreshed) throw new Error("PayPal was checked, but the updated session could not be loaded.");
    return { checked: true, status: refreshed.status, flowType: session.flow_type, amountKes: Number(session.amount_kes), captureId: captureInfo.id };
  });


export const getAdminPayPalWebhookEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({}).parse(input))
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Only Muchera administrators can view PayPal webhook history.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: events, error } = await db.from("paypal_webhook_events")
      .select("id,paypal_event_id,event_type,resource_id,processing_status,processing_error,received_at,processed_at")
      .order("received_at", { ascending: false }).limit(30);
    if (error) throw new Error("PayPal webhook history could not be loaded.");
    const rows = events ?? [];
    const resourceIds = [...new Set(rows.map((event: any) => event.resource_id).filter((value: any): value is string => typeof value === "string"))];
    const [byCapture, byOrder] = resourceIds.length ? await Promise.all([
      db.from("paypal_payment_sessions").select("id,paypal_capture_id").in("paypal_capture_id", resourceIds),
      db.from("paypal_payment_sessions").select("id,paypal_order_id").in("paypal_order_id", resourceIds),
    ]) : [{ data: [] }, { data: [] }];
    const sessionByResource = new Map<string, string>();
    for (const session of byCapture.data ?? []) if (session.paypal_capture_id) sessionByResource.set(session.paypal_capture_id, session.id);
    for (const session of byOrder.data ?? []) if (session.paypal_order_id) sessionByResource.set(session.paypal_order_id, session.id);
    return rows.map((event: any) => ({
      id: event.id,
      eventId: event.paypal_event_id,
      eventType: event.event_type,
      resourceId: event.resource_id,
      status: event.processing_status,
      error: event.processing_error,
      receivedAt: event.received_at,
      processedAt: event.processed_at,
      sessionId: event.resource_id ? sessionByResource.get(event.resource_id) ?? null : null,
    }));
  });
