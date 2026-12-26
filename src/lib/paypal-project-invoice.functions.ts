import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({
  quoteId: z.string().uuid(),
  paymentType: z.enum(["deposit", "full", "balance"]),
});

async function getDb() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

async function getInvoiceContext(quoteId: string, userId: string, isAdmin: boolean) {
  const db = await getDb();
  const { data: quote, error: quoteError } = await db.from("project_quotes").select("*").eq("id", quoteId).maybeSingle();
  if (quoteError || !quote || quote.status !== "accepted") throw new Error("Only an accepted invoice can be paid.");
  const { data: project, error: projectError } = await db.from("client_projects")
    .select("id,user_id,title,contact_name,contact_email,payment_preference")
    .eq("id", quote.project_id).maybeSingle();
  if (projectError || !project) throw new Error("The project linked to this invoice could not be found.");
  if (!isAdmin && project.user_id !== userId) throw new Error("You do not have permission to pay this invoice.");
  if (!["direct", "discuss", "upfront"].includes(project.payment_preference)) {
    throw new Error("This project uses an external payment arrangement. Please follow the agreed payment method in your project chat.");
  }
  const total = Number(quote.total_amount);
  if (!Number.isSafeInteger(total) || total <= 0 || (quote.payment_plan === "50_50" && total < 2)) {
    throw new Error("The accepted invoice has an invalid total for its payment plan.");
  }
  return { db, quote, project, total };
}

function amountFor(total: number, paymentType: "deposit" | "full" | "balance") {
  return paymentType === "full" ? total : paymentType === "deposit" ? Math.ceil(total / 2) : total - Math.ceil(total / 2);
}

async function settleProjectPayPalSession(db: any, session: any, capture: any) {
  const purchase = capture.purchase_units?.find((unit: any) => unit.reference_id === session.id);
  const captureInfo = purchase?.payments?.captures?.find((item: any) => item.status === "COMPLETED");
  if (capture.status !== "COMPLETED" || !captureInfo ||
      captureInfo.amount?.currency_code !== "USD" ||
      captureInfo.amount?.value !== Number(session.amount_usd).toFixed(2) ||
      purchase?.reference_id !== session.id) {
    throw new Error("PayPal has not confirmed the exact amount for this invoice payment.");
  }

  const paymentId = session.metadata?.project_payment_id;
  if (typeof paymentId !== "string") throw new Error("The invoice payment ledger reference is missing.");
  const now = new Date().toISOString();

  const { data: ledger, error: ledgerReadError } = await db.from("project_payments")
    .select("id,status,payment_method,paypal_session_id")
    .eq("id", paymentId).eq("paypal_session_id", session.id).maybeSingle();
  if (ledgerReadError || !ledger) throw new Error("PayPal confirmed payment, but the invoice ledger needs reconciliation. Do not pay again.");

  if (session.status !== "completed") {
    const { data: sessionUpdated, error: sessionError } = await db.from("paypal_payment_sessions").update({
      status: "completed",
      paypal_capture_id: captureInfo.id,
      paypal_payer_id: capture.payer?.payer_id ?? null,
      paypal_payer_email: capture.payer?.email_address ?? null,
      paid_at: session.paid_at ?? now,
      updated_at: now,
    }).eq("id", session.id).in("status", ["created", "approved", "expired"]).select("id").maybeSingle();
    if (sessionError) throw new Error("PayPal confirmed payment, but the payment session needs reconciliation. Do not pay again.");
    if (!sessionUpdated) {
      const { data: latest, error: latestError } = await db.from("paypal_payment_sessions")
        .select("status,paypal_capture_id").eq("id", session.id).maybeSingle();
      if (latestError || latest?.status !== "completed" || latest.paypal_capture_id !== captureInfo.id) {
        throw new Error("PayPal confirmed payment, but the payment session needs reconciliation. Do not pay again.");
      }
    }
  } else if (session.paypal_capture_id && session.paypal_capture_id !== captureInfo.id) {
    throw new Error("The PayPal capture reference does not match this completed session. Contact the studio.");
  }

  if (ledger.status !== "paid") {
    const { data: paymentUpdated, error: paymentError } = await db.from("project_payments").update({
      status: "paid", paid_at: ledger.paid_at ?? now, updated_at: now,
      result_description: "PayPal capture verified server-side.",
    }).eq("id", paymentId).eq("paypal_session_id", session.id).eq("status", "pending")
      .select("id").maybeSingle();
    if (paymentError) throw new Error("PayPal capture is recorded; invoice settlement is awaiting reconciliation. Do not pay again.");
    if (!paymentUpdated) {
      const { data: latestPayment, error: latestPaymentError } = await db.from("project_payments")
        .select("status").eq("id", paymentId).eq("paypal_session_id", session.id).maybeSingle();
      if (latestPaymentError || latestPayment?.status !== "paid") {
        throw new Error("PayPal capture is recorded; invoice settlement is awaiting reconciliation. Do not pay again.");
      }
    }
  }
  return { completed: true, amountKes: Number(session.amount_kes), amountUsd: session.amount_usd };
}

export const createPayPalProjectInvoiceCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const isAdmin = !role.error && !!role.data;
    const { db, quote, project, total } = await getInvoiceContext(data.quoteId, context.userId, isAdmin);
    const expectedType = quote.payment_plan === "full_upfront" ? "full" : "deposit";
    if (data.paymentType !== expectedType && !(quote.payment_plan === "50_50" && data.paymentType === "balance")) {
      throw new Error("This payment step does not match the accepted invoice.");
    }
    if (data.paymentType === "balance") {
      const { data: deposit, error } = await db.from("project_payments").select("id").eq("quote_id", quote.id).eq("payment_type", "deposit").eq("status", "paid").maybeSingle();
      if (error || !deposit) throw new Error("The 50% deposit must be confirmed before paying the balance.");
    }
    const { data: existing, error: existingError } = await db.from("project_payments")
      .select("id,status,payment_method,paypal_session_id").eq("quote_id", quote.id)
      .eq("payment_type", data.paymentType).in("status", ["pending", "paid"]).maybeSingle();
    if (existingError) throw new Error("We could not verify the invoice payment stage.");
    if (existing?.status === "paid") throw new Error("This invoice payment stage has already been paid.");
    if (existing?.status === "pending" && existing.payment_method === "paypal" && existing.paypal_session_id) {
      const { data: priorSession, error: priorSessionError } = await db.from("paypal_payment_sessions")
        .select("*").eq("id", existing.paypal_session_id).maybeSingle();
      if (priorSessionError || !priorSession) throw new Error("We could not verify the previous PayPal checkout. It remains pending; do not pay again.");
      if (priorSession.status === "completed") throw new Error("This invoice payment is already completed. Refresh the invoice to see the receipt.");
      if (!priorSession.paypal_order_id) throw new Error("The previous PayPal checkout is still being prepared. Refresh and check its status before retrying.");
      const { getPayPalOrder } = await import("@/lib/paypal.server");
      let priorOrder;
      try { priorOrder = await getPayPalOrder(priorSession.paypal_order_id); }
      catch { throw new Error("We could not verify the previous PayPal transaction. It remains pending to prevent a duplicate charge. Please retry the status check shortly."); }
      if (priorOrder.status === "COMPLETED") {
        const result = await settleProjectPayPalSession(db, priorSession, priorOrder);
        throw new Error(result.completed ? "This invoice payment has been confirmed. Refresh the invoice." : "Payment reconciliation is still pending. Do not pay again.");
      }
      if (priorOrder.status === "APPROVED") {
        const { capturePayPalOrder } = await import("@/lib/paypal.server");
        const recovered = await capturePayPalOrder(priorSession.paypal_order_id);
        await settleProjectPayPalSession(db, priorSession, recovered);
        throw new Error("Your previous PayPal payment has been confirmed. Refresh the invoice.");
      }
      if (priorOrder.status === "CREATED" && new Date(priorSession.expires_at).getTime() > Date.now()) {
        const approvalUrl = priorOrder.links?.find((link: any) => link.rel === "approve" || link.rel === "payer-action")?.href;
        if (approvalUrl) return { sessionId: priorSession.id, approvalUrl, amountKes: Number(priorSession.amount_kes), amountUsd: priorSession.amount_usd, exchangeRate: Number(priorSession.exchange_rate), expiresAt: priorSession.expires_at };
        throw new Error("The existing PayPal checkout is still active. Reopen the invoice and check its status; do not create another payment.");
      }
      if (priorOrder.status === "CREATED" && new Date(priorSession.expires_at).getTime() <= Date.now()) {
        const { error: expireError } = await db.from("paypal_payment_sessions").update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", priorSession.id).eq("status", "created");
        if (expireError) throw new Error("The expired checkout could not be safely closed. Do not start another payment yet.");
        const { error: ledgerError } = await db.from("project_payments").update({ status: "failed", result_description: "PayPal confirmed the order was not approved before expiry.", updated_at: new Date().toISOString() })
          .eq("id", existing.id).eq("status", "pending");
        if (ledgerError) throw new Error("The previous checkout was closed, but its ledger needs reconciliation before retrying.");
      } else {
        throw new Error("The previous PayPal payment is still being reconciled. Do not start another checkout.");
      }
    } else if (existing?.status === "pending") {
      throw new Error("An M-PESA prompt is already pending for this invoice stage. Complete it or wait for it to be reconciled."); 
    }
    const amountKes = amountFor(total, data.paymentType);
    const { getKesUsdRate, convertKesToUsd, createPayPalOrder } = await import("@/lib/paypal.server");
    const rate = await getKesUsdRate();
    const amountUsd = convertKesToUsd(amountKes, rate.usdPerKes);
    const sessionId = crypto.randomUUID();
    const paymentId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const { error: sessionError } = await db.from("paypal_payment_sessions").insert({
      id: sessionId, flow_type: "project_invoice", project_quote_id: quote.id,
      customer_email: project.contact_email, amount_kes: amountKes, exchange_rate: rate.usdPerKes,
      amount_usd: amountUsd, idempotency_key: crypto.randomUUID(), expires_at: expiresAt,
      metadata: { project_payment_id: paymentId, project_id: project.id, payment_type: data.paymentType,
        rate_source: rate.source, rate_observed_at: rate.observedAt },
    });
    if (sessionError) throw new Error("Could not create a secure PayPal invoice session.");
    const { error: paymentError } = await db.from("project_payments").insert({
      id: paymentId, project_id: project.id, quote_id: quote.id, payment_type: data.paymentType,
      amount: amountKes, phone: null, payment_method: "paypal", paypal_session_id: sessionId,
      status: "pending", created_by: context.userId,
    });
    if (paymentError) {
      await db.from("paypal_payment_sessions").update({ status: "failed" }).eq("id", sessionId);
      throw new Error("Could not reserve this invoice payment stage. Refresh the invoice and try again.");
    }
    try {
      const origin = "https://muchera.co.ke";
      const order = await createPayPalOrder({
        sessionId, amountUsd, description: "Muchera project invoice " + project.id.slice(0, 8),
        returnUrl: origin + "/projects/" + project.id + "?paypal=return&session=" + sessionId,
        cancelUrl: origin + "/projects/" + project.id + "?paypal=cancel&session=" + sessionId,
      });
      const approvalUrl = order.links?.find((link: any) => link.rel === "approve" || link.rel === "payer-action")?.href;
      if (!order.id || !approvalUrl) throw new Error("PayPal did not return a buyer approval link.");
      const { error: orderUpdateError } = await db.from("paypal_payment_sessions").update({
        paypal_order_id: order.id, updated_at: new Date().toISOString(),
      }).eq("id", sessionId).eq("status", "created");
      if (orderUpdateError) throw new Error("Could not save the PayPal order reference.");
      return { sessionId, approvalUrl, amountKes, amountUsd, exchangeRate: rate.usdPerKes, expiresAt };
    } catch (error) {
      await db.from("paypal_payment_sessions").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", sessionId);
      await db.from("project_payments").update({ status: "failed", result_description: "PayPal checkout could not be started." }).eq("id", paymentId).eq("status", "pending");
      throw error instanceof Error ? error : new Error("Could not start PayPal checkout.");
    }
  });

export const capturePayPalProjectInvoiceCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ sessionId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const isAdmin = !role.error && !!role.data;
    const db = await getDb();
    const { data: session, error } = await db.from("paypal_payment_sessions").select("*")
      .eq("id", data.sessionId).eq("flow_type", "project_invoice").maybeSingle();
    if (error || !session) throw new Error("PayPal invoice session not found.");
    const { data: quote, error: quoteError } = await db.from("project_quotes").select("id,project_id,status").eq("id", session.project_quote_id).maybeSingle();
    if (quoteError || !quote || quote.status !== "accepted") throw new Error("The accepted invoice could not be verified.");
    const { data: project, error: projectError } = await db.from("client_projects").select("id,user_id").eq("id", quote.project_id).maybeSingle();
    if (projectError || !project || (!isAdmin && project.user_id !== context.userId)) throw new Error("You do not have permission to complete this invoice payment.");
    const { getPayPalOrder, capturePayPalOrder } = await import("@/lib/paypal.server");
    if (!session.paypal_order_id) throw new Error("PayPal order reference is missing.");
    let order;
    try { order = await getPayPalOrder(session.paypal_order_id); }
    catch { throw new Error("PayPal's current payment status could not be verified. Your payment remains protected from duplicate checkout; try checking again shortly."); }
    if (order.status === "COMPLETED") return settleProjectPayPalSession(db, session, order);
    if (order.status === "APPROVED") {
      const captured = await capturePayPalOrder(session.paypal_order_id);
      return settleProjectPayPalSession(db, session, captured);
    }
    if (new Date(session.expires_at).getTime() <= Date.now() && order.status === "CREATED") {
      const now = new Date().toISOString();
      const { error: expireError } = await db.from("paypal_payment_sessions").update({ status: "expired", updated_at: now })
        .eq("id", session.id).eq("status", "created");
      if (expireError) throw new Error("The expired PayPal checkout could not be closed. Please retry the status check.");
      const paymentId = session.metadata?.project_payment_id;
      if (typeof paymentId === "string") {
        const { error: ledgerError } = await db.from("project_payments").update({
          status: "failed", result_description: "PayPal confirmed the order was not approved before expiry.", updated_at: now,
        }).eq("id", paymentId).eq("paypal_session_id", session.id).eq("status", "pending");
        if (ledgerError) throw new Error("The checkout expired, but its invoice ledger needs reconciliation.");
      }
      return { completed: false, expired: true, amountKes: Number(session.amount_kes) };
    }
    if (order.status === "VOIDED") throw new Error("PayPal confirms this checkout was voided. You may safely start a new payment.");
    throw new Error("PayPal has not completed this payment yet. Return to PayPal or check again shortly.");

  });
