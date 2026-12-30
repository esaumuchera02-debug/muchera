import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { canSettleFromQuery, isTerminalSafaricomFailure, shouldReconcilePendingPayment } from "./print-payment-status";
import { normalizeStkQueryResponse, parseStkCallback, validateSuccessfulStkEvidence } from "./mpesa-verification";
const db = supabaseAdmin as any;

type StkResult = { ResponseCode?: string; ResponseDescription?: string; MerchantRequestID?: string; CheckoutRequestID?: string; errorMessage?: string };

export class StkPushRequestError extends Error {
  constructor(message: string, readonly retrySafe: boolean) {
    super(message);
    this.name = "StkPushRequestError";
  }
}

function config() {
  const env = process.env["MPESA_ENV"] === "sandbox" ? "sandbox" : "production";
  const root = env === "sandbox" ? "https://sandbox.safaricom.co.ke" : "https://api.safaricom.co.ke";
  const consumerKey = process.env["MPESA_CONSUMER_KEY"];
  const consumerSecret = process.env["MPESA_CONSUMER_SECRET"];
  const shortcode = process.env["MPESA_SHORTCODE"];
  const tillNumber = process.env["MPESA_TILL_NUMBER"];
  const passkey = process.env["MPESA_PASSKEY"];
  const transactionType = process.env["MPESA_TRANSACTION_TYPE"] || "CustomerPayBillOnline";
  const callbackUrl = process.env["MPESA_CALLBACK_URL"] || "https://muchera.co.ke/api/mpesa/callback";
  if (!consumerKey || !consumerSecret || !shortcode || !passkey) throw new Error("M-PESA credentials are not fully configured in Lovable Cloud secrets.");
  if (transactionType === "CustomerBuyGoodsOnline" && !tillNumber) throw new Error("MPESA_TILL_NUMBER is required for Buy Goods STK Push.");
  if (transactionType !== "CustomerPayBillOnline" && transactionType !== "CustomerBuyGoodsOnline") throw new Error("MPESA_TRANSACTION_TYPE must be CustomerPayBillOnline or CustomerBuyGoodsOnline.");
  if (!callbackUrl.startsWith("https://")) throw new Error("The M-PESA callback URL must use HTTPS.");
  return { root, consumerKey, consumerSecret, shortcode, tillNumber, passkey, callbackUrl, transactionType };
}

async function accessToken() {
  const c = config();
  const auth = btoa(`${c.consumerKey}:${c.consumerSecret}`);
  let response: Response;
  try {
    response = await fetch(`${c.root}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: { Authorization: `Basic ${auth}` },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error("Daraja OAuth network or timeout failure; authentication can be retried.");
  }
  let payload: unknown = null;
  try {
    payload = JSON.parse(await response.text()) as unknown;
  } catch {
    // The status code is still useful when Daraja returns a gateway or proxy error page.
  }
  const data = payload && typeof payload === "object" && !Array.isArray(payload)
    ? payload as Record<string, unknown>
    : {};
  const token = data["access_token"];
  if (!response.ok || typeof token !== "string" || !token) {
    const code = typeof data["errorCode"] === "string" ? `, code ${data["errorCode"]}` : "";
    throw new Error(`Daraja OAuth authentication failed (HTTP ${response.status}${code}). Check production app credentials and API product access.`);
  }
  return token;
}

function darajaTimestamp() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? "";
  return value("year") + value("month") + value("day") + value("hour") + value("minute") + value("second");
}

function password(shortcode: string, passkey: string, timestamp: string) {
  return btoa(`${shortcode}${passkey}${timestamp}`);
}

export async function sendStkPush(input: { phone: string; amount: number; accountReference: string; description: string }): Promise<StkResult> {
  let c: ReturnType<typeof config>;
  try {
    c = config();
  } catch (error) {
    throw new StkPushRequestError(error instanceof Error ? error.message : "M-PESA configuration is incomplete.", true);
  }
  let token: string;
  try {
    token = await accessToken();
  } catch (error) {
    // Authentication/configuration failed before an STK request was submitted.
    throw new StkPushRequestError(error instanceof Error ? error.message : "Could not authenticate with M-PESA.", true);
  }
  const timestamp = darajaTimestamp();
  let response: Response;
  try {
    response = await fetch(`${c.root}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: c.shortcode,
      Password: password(c.shortcode, c.passkey, timestamp),
      Timestamp: timestamp,
      TransactionType: c.transactionType,
      Amount: input.amount,
      PartyA: input.phone,
      PartyB: c.transactionType === "CustomerBuyGoodsOnline" ? c.tillNumber : c.shortcode,
      PhoneNumber: input.phone,
      CallBackURL: c.callbackUrl,
      AccountReference: input.accountReference.slice(0, 12),
      TransactionDesc: input.description.slice(0, 13),
    }),
    });
  } catch (error) {
    // A network failure after submission is ambiguous: Safaricom may have received the request.
    throw new StkPushRequestError(error instanceof Error ? error.message : "The STK request response could not be reached. Check payment status before retrying.", false);
  }
  const rawResponse = await response.text();
  let data: StkResult;
  try {
    data = JSON.parse(rawResponse) as StkResult;
  } catch {
    throw new StkPushRequestError("Safaricom returned a non-JSON STK response (HTTP " + response.status + "). " + rawResponse.slice(0, 300), false);
  }
  if (!response.ok || data.ResponseCode !== "0" || !data.CheckoutRequestID || !data.MerchantRequestID) {
    const reason = data.errorMessage || data.ResponseDescription || "Safaricom did not accept the STK request.";
    throw new StkPushRequestError("Safaricom STK error (HTTP " + response.status + ", code " + (data.ResponseCode || "not supplied") + "): " + reason, Boolean(data.ResponseCode && data.ResponseCode !== "0"));
  }
  return data;
}

export async function verifyStkPayment(checkoutRequestId: string, expectedMerchantRequestId?: string | null) {
  const c = config();
  const token = await accessToken();
  const timestamp = darajaTimestamp();
  let response: Response;
  try {
    response = await fetch(`${c.root}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        BusinessShortCode: c.shortcode,
        Password: password(c.shortcode, c.passkey, timestamp),
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error("Daraja STK Query network or timeout failure; the payment remains pending and will be retried.");
  }

  let raw: string;
  try {
    raw = await response.text();
  } catch {
    throw new Error(`Daraja STK Query response could not be read (HTTP ${response.status}); retry is required.`);
  }
  let payload: unknown = null;
  if (raw) {
    try {
      payload = JSON.parse(raw) as unknown;
    } catch {
      if (response.status !== 429 && response.status !== 408 && response.status < 500) {
        throw new Error(`Daraja STK Query returned a non-JSON response (HTTP ${response.status}); retry is required.`);
      }
    }
  }

  const normalized = normalizeStkQueryResponse(checkoutRequestId, response.status, payload);
  if (normalized.kind === "in_progress") {
    return { CheckoutRequestID: checkoutRequestId, ResultCode: "4999", ResultDesc: normalized.description };
  }
  if (normalized.kind === "retry") {
    const code = normalized.responseCode ? `, Safaricom code ${normalized.responseCode}` : "";
    throw new Error(`${normalized.reason} (HTTP ${normalized.httpStatus}${code}).`);
  }
  if (expectedMerchantRequestId && normalized.result.MerchantRequestID &&
      normalized.result.MerchantRequestID !== expectedMerchantRequestId) {
    throw new Error("Daraja STK Query MerchantRequestID did not match the stored payment.");
  }
  return normalized.result;
}

async function sendVerifiedPaymentReceipt(payment: any) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const now = new Date().toISOString();
  const staleBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  let { data: claim, error: claimError } = await db.from("project_payments")
    .update({ receipt_email_status: "sending", receipt_email_error: null, updated_at: now })
    .eq("id", payment.id).eq("status", "paid").in("receipt_email_status", ["pending", "failed"]).select("id").maybeSingle();
  if (!claimError && !claim) {
    const legacy = await db.from("project_payments")
      .update({ receipt_email_status: "sending", receipt_email_error: null, updated_at: now })
      .eq("id", payment.id).eq("status", "paid").is("receipt_email_status", null).select("id").maybeSingle();
    claim = legacy.data;
    claimError = legacy.error;
  }
  if (!claimError && !claim) {
    const retry = await db.from("project_payments")
      .update({ receipt_email_status: "sending", receipt_email_error: null, updated_at: now })
      .eq("id", payment.id).eq("status", "paid").eq("receipt_email_status", "sending")
      .lt("updated_at", staleBefore).select("id").maybeSingle();
    claim = retry.data;
    claimError = retry.error;
  }
  if (claimError || !claim) return;
  try {
    const [{ data: project, error: projectError }, { data: quote, error: quoteError }] = await Promise.all([
      db.from("client_projects").select("id,title,contact_name,contact_email").eq("id", payment.project_id).maybeSingle(),
      db.from("project_quotes").select("total_amount").eq("id", payment.quote_id).maybeSingle(),
    ]);
    if (projectError || quoteError || !project) throw new Error("Could not load project details for the payment receipt.");
    if (!project.contact_email) {
      await db.from("project_payments").update({ receipt_email_status: "suppressed", receipt_email_error: "No client email address is saved on this project." }).eq("id", payment.id);
      return;
    }
    const total = Number(quote?.total_amount ?? 0);
    const amount = Number(payment.amount);
    const remaining = payment.payment_type === "deposit" ? Math.max(0, total - amount) : 0;
    const paymentType = payment.payment_type === "deposit" ? "50% commencement deposit" : payment.payment_type === "balance" ? "50% balance" : "Full upfront payment";
    const money = (value: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(value);
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const { buildBrandedPdf } = await import("@/lib/branded-pdf.server");
    const paymentDate = new Date(payment.paid_at || new Date().toISOString()).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT";
    const receiptPdf = buildBrandedPdf({
      kind: "RECEIPT", number: String(payment.mpesa_receipt || payment.id), date: paymentDate,
      recipient: String(project.contact_name || "Client"), email: String(project.contact_email),
      title: String(project.title || "Studio project"), description: "Verified M-PESA payment for the project invoice.",
      rows: [
        { label: "Project reference", value: "MUCH-" + String(project.id).slice(0, 8).toUpperCase() },
        { label: "Payment stage", value: paymentType },
        { label: "M-PESA receipt", value: String(payment.mpesa_receipt || "—") },
        { label: "Invoice total", value: money(total) },
        { label: "Remaining balance", value: money(Math.max(0, total - amount)) },
      ],
      totalLabel: "AMOUNT PAID", total: money(amount),
      note: "This receipt confirms the payment shown above only.",
    });
    const result = await sendTemplateEmail("payment-receipt", project.contact_email, {
      idempotencyKey: "project-payment-receipt-" + payment.id,
      attachments: [{ filename: "Muchera-Receipt-" + String(payment.mpesa_receipt || payment.id) + ".pdf", content: receiptPdf, content_type: "application/pdf" }],
      templateData: {
        name: project.contact_name || "there",
        projectTitle: project.title || "Studio project",
        reference: "MUCH-" + String(project.id).slice(0, 8).toUpperCase(),
        paymentType,
        amount: money(amount),
        receipt: payment.mpesa_receipt,
        paymentDate,
        quoteTotal: total > 0 ? money(total) : undefined,
        remainingBalance: payment.payment_type === "deposit" ? money(remaining) : money(0),
      },
    });
    await db.from("project_payments").update({
      receipt_email_status: result.sent ? "sent" : "suppressed",
      receipt_email_sent_at: result.sent ? new Date().toISOString() : null,
      receipt_email_error: result.sent ? null : "Recipient email is suppressed by the email provider.",
      updated_at: new Date().toISOString(),
    }).eq("id", payment.id);
  } catch (error) {
    console.error("[M-PESA receipt email] Sending failed.", { errorType: error instanceof Error ? error.name : "unknown" });
    await db.from("project_payments").update({
      receipt_email_status: "failed",
      receipt_email_error: error instanceof Error ? error.message.slice(0, 500) : "Receipt email could not be sent.",
      updated_at: new Date().toISOString(),
    }).eq("id", payment.id);
  }
}

export type PaymentLedger = "print" | "project" | "sale" | "offer";

const LEDGER_TABLES: Record<PaymentLedger, string> = {
  print: "print_order_payments",
  project: "project_payments",
  sale: "custom_offer_sale_payments",
  offer: "custom_offer_payments",
};

async function sendPrintReceipt(printPayment: any, receipt: string | null) {
    try {
      const {data:order,error:orderError}=await db.from("print_orders").select("id,order_number,customer_name,customer_email,customer_phone,items,total_amount,fulfilment_method,delivery_address").eq("id",printPayment.order_id).maybeSingle();
      if(orderError || !order) throw new Error("Could not load the paid print order for its receipt email.");
      const {sendTemplateEmail}=await import("@/lib/email-templates/send-email");
      const {buildBrandedPdf}=await import("@/lib/branded-pdf.server");
      const printReceiptPdf=buildBrandedPdf({
        kind:"RECEIPT",number:String(order.order_number),
        date:new Date().toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})+" EAT",
        recipient:String(order.customer_name||"Client"),email:String(order.customer_email),
        title:"Online print order payment receipt",
        description:"Verified payment for your Muchera Origin print order.",
        rows:[
          ...(Array.isArray(order.items)?order.items.map((item:any,index:number)=>({label:(index+1)+". "+String(item.name)+" (Qty "+String(item.quantity)+")",value:String(item.unit||"")})):[]),
          {label:"M-PESA receipt",value:receipt || "Confirmed by Safaricom"},
          {label:"Order reference",value:String(order.order_number)},
        ],
        totalLabel:"AMOUNT PAID",total:"KES "+Number(printPayment.amount).toLocaleString("en-KE"),
        note:"This receipt confirms payment for the online print order shown above.",
      });
      const emailResult=await sendTemplateEmail("print-order-receipt",order.customer_email,{
        idempotencyKey:"print-order-receipt:"+printPayment.id,
        attachments:[{filename:String(order.order_number)+"-receipt.pdf",content:printReceiptPdf,content_type:"application/pdf"}],
        templateData:{
          name:order.customer_name,orderNumber:order.order_number,amount:Number(printPayment.amount),receipt:receipt || "Confirmed by Safaricom",
          items:Array.isArray(order.items)?order.items.map((item:any)=>({name:item.name,quantity:item.quantity,unit:item.unit})):[],
          email:order.customer_email,phone:order.customer_phone,
        },
      });
      if(!emailResult.sent) console.warn("[PRINT ORDER EMAIL] Payment receipt recipient suppressed",{orderId:order.id});
    } catch(emailError) {
      console.error("[PRINT ORDER EMAIL] Verified payment receipt failed",{paymentId:printPayment.id,errorType:emailError instanceof Error?emailError.name:"unknown"});
    }
}

async function sendCustomOfferPaymentConfirmation(payment: any, offer: any, paidTotal: number) {
  if (!offer.client_email) return;
  try {
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    await sendTemplateEmail("project-update", offer.client_email, {
      idempotencyKey: "custom-offer-payment:" + payment.id,
      templateData: {
        name: offer.client_name || "there",
        title: offer.offer_number,
        reference: offer.offer_number,
        status: "M-PESA payment confirmed",
        note: "We have confirmed your payment of KES " + Number(payment.amount).toLocaleString("en-KE") + ". M-PESA receipt: " + (payment.mpesa_receipt || "Confirmed by Safaricom") + ". Total received: KES " + paidTotal.toLocaleString("en-KE") + " of KES " + Number(offer.total_amount).toLocaleString("en-KE") + ".",
        updatedAt: new Date().toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT",
      },
    });
  } catch (emailError) {
    console.error("[CUSTOM OFFER EMAIL] Payment confirmation failed.", { errorType: emailError instanceof Error ? emailError.name : "unknown" });
  }
}

/** Replays idempotent business-state updates for a ledger row already verified as paid. */
async function syncPaidPaymentState(ledger: Exclude<PaymentLedger, "print">, payment: any) {
  const now = new Date().toISOString();

  if (ledger === "project") {
    const { data: paidPayments, error: paidPaymentsError } = await db.from("project_payments")
      .select("payment_type").eq("project_id", payment.project_id).eq("status", "paid");
    if (paidPaymentsError) throw new Error("Paid M-PESA payment is recorded, but project payment stages could not be checked.");
    const paymentStage = (paidPayments ?? []).some((row: any) => row.payment_type !== "deposit")
      ? "settled"
      : (paidPayments ?? []).some((row: any) => row.payment_type === "deposit") ? "funded" : null;
    if (!paymentStage) return;
    const { error: projectUpdateError } = await db.from("client_projects")
      .update({ payment_stage: paymentStage }).eq("id", payment.project_id);
    if (projectUpdateError) throw new Error("M-PESA payment is recorded, but the project payment stage could not be synchronized.");
    return;
  }

  if (ledger === "sale") {
    const { data: sale, error: saleError } = await db.from("custom_offer_sales")
      .update({ status: "paid", paid_at: payment.paid_at || now, updated_at: now })
      .eq("id", payment.sale_id).eq("status", "pending_payment").select("id").maybeSingle();
    if (saleError) throw new Error("M-PESA payment is recorded, but the custom offer sale could not be marked paid: " + saleError.message);
    let paidSale = sale;
    if (!paidSale) {
      const { data: existingSale, error: existingSaleError } = await db.from("custom_offer_sales")
        .select("id,status").eq("id", payment.sale_id).maybeSingle();
      if (existingSaleError || existingSale?.status !== "paid") {
        throw new Error("M-PESA payment is recorded, but the linked custom offer sale is not marked paid.");
      }
      paidSale = existingSale;
    }
    const { sendCustomOfferReceiptEmail } = await import("./custom-offer-receipt.server");
    await sendCustomOfferReceiptEmail(paidSale, payment.mpesa_receipt);
    return;
  }

  const { data: offer, error: offerError } = await db.from("custom_offers")
    .select("id,offer_number,client_name,client_email,total_amount").eq("id", payment.offer_id).maybeSingle();
  if (offerError || !offer) throw new Error("M-PESA payment is recorded, but the linked custom offer could not be loaded.");
  const { data: paidRows, error: paidError } = await db.from("custom_offer_payments")
    .select("amount").eq("offer_id", offer.id).eq("status", "paid");
  if (paidError) throw new Error("M-PESA payment is recorded, but the custom offer balance could not be calculated.");
  const paidTotal = (paidRows ?? []).reduce((sum: number, row: any) => sum + Number(row.amount), 0);
  const { error: offerUpdateError } = await db.from("custom_offers").update({
    status: paidTotal >= Number(offer.total_amount) ? "paid" : "partially_paid",
    updated_at: now,
  }).eq("id", offer.id).in("status", ["accepted", "partially_paid", "paid", "expired"]);
  if (offerUpdateError) throw new Error("M-PESA payment is recorded, but the custom offer balance could not be synchronized.");
  await sendCustomOfferPaymentConfirmation(payment, offer, paidTotal);
}

/** Marks a pending attempt paid. Only the caller that wins the update runs the follow-up work. */
async function settlePayment(ledger: PaymentLedger, payment: any, receipt: string | null) {
  const now = new Date().toISOString();

  if (ledger === "print") {
    // The RPC locks and validates both rows, then commits payment + order together.
    // This client call is server-only and uses the service-role Supabase client.
    const { data: settlement, error: settlementError } = await db.rpc("settle_print_order_payment", {
      p_payment_id: payment.id,
      p_checkout_request_id: String(payment.checkout_request_id),
      p_merchant_request_id: payment.merchant_request_id ? String(payment.merchant_request_id) : null,
      p_amount: Number(payment.amount),
      p_phone: String(payment.phone),
      p_result_code: "0",
      p_mpesa_receipt: receipt,
      p_result_description: "Payment confirmed by Safaricom STK query",
    });

    if (settlementError || settlement?.success !== true) {
      console.error("[M-PESA settlement] Atomic print-order settlement failed; payment remains held for review.", {
        paymentId: payment.id,
        orderId: payment.order_id,
        databaseCode: settlementError?.code ?? null,
        reason: settlementError?.message?.slice(0, 300) ?? "Settlement RPC did not confirm success.",
      });
      return;
    }

    // A repeated verified settlement is also a recovery opportunity for a
    // receipt email that failed after the original payment transition.
    await sendPrintReceipt(payment, receipt ?? payment.mpesa_receipt ?? null);
    return;
  }

  const { data: updated, error } = await db.from(LEDGER_TABLES[ledger]).update({
    status: "paid", mpesa_receipt: receipt, result_code: "0", result_description: "Payment confirmed by Safaricom STK query",
    paid_at: now, updated_at: now,
    ...(ledger === "project" ? { receipt_email_status: "pending", receipt_email_error: null } : {}),
  }).eq("id", payment.id).eq("status", "pending").select("id").maybeSingle();
  if (error || !updated) return;

  await syncPaidPaymentState(ledger, { ...payment, status: "paid", mpesa_receipt: receipt, paid_at: now });

  if (ledger === "project") {
    await sendVerifiedPaymentReceipt({ ...payment, status: "paid", mpesa_receipt: receipt, paid_at: now, receipt_email_status: "pending" });
  } else if (ledger === "sale") {
    // Receipt delivery is handled by syncPaidPaymentState so reconciliation can retry it too.
  } else if (ledger === "offer") {
    // Confirmation delivery is handled by syncPaidPaymentState for retries.
  }
}
async function failPayment(ledger: PaymentLedger, payment: any, result: { ResultCode?: string | number; ResultDesc?: string }) {
  const now = new Date().toISOString();
  const { data: updated } = await db.from(LEDGER_TABLES[ledger]).update({
    status: "failed", result_code: String(result.ResultCode), result_description: String(result.ResultDesc || "Safaricom did not confirm the payment."), updated_at: now,
  }).eq("id", payment.id).eq("status", "pending").select("id").maybeSingle();
  if (!updated) return;
  if (ledger === "print") await db.from("print_orders").update({ status: "payment_failed", updated_at: now }).eq("id", payment.order_id).eq("status", "payment_pending");
  if (ledger === "sale") await db.from("custom_offer_sales").update({ status: "payment_failed", updated_at: now }).eq("id", payment.sale_id).eq("status", "pending_payment");
}

/** A callback that arrives after the query already settled the payment still supplies the receipt code. */
async function backfillReceipt(ledger: PaymentLedger, payment: any, callback: any) {
  if (payment.mpesa_receipt || payment.status !== "paid") return;
  const parsed = parseStkCallback({ Body: { stkCallback: callback } });
  if (!parsed || parsed.checkoutRequestId !== payment.checkout_request_id || parsed.resultCode !== "0") return;
  if (parsed.merchantRequestId && payment.merchant_request_id && parsed.merchantRequestId !== payment.merchant_request_id) return;
  if (parsed.metadataErrors.length) return;
  if (parsed.metadata.amount !== undefined && parsed.metadata.amount !== Number(payment.amount)) return;
  if (parsed.metadata.phone !== undefined && parsed.metadata.phone !== payment.phone) return;
  const receipt = parsed.metadata.receipt;
  if (!receipt) return;

  // A late callback is not independently authenticated by Daraja. Re-query the
  // exact checkout before accepting its receipt metadata into an already-paid row.
  try {
    const verified = await verifyStkPayment(String(payment.checkout_request_id), payment.merchant_request_id);
    const evidence = validateSuccessfulStkEvidence({
      checkoutRequestId: String(payment.checkout_request_id),
      merchantRequestId: payment.merchant_request_id ? String(payment.merchant_request_id) : null,
      amount: Number(payment.amount),
      phone: String(payment.phone),
    }, parsed, verified);
    if (!evidence.valid || evidence.receipt !== receipt) {
      console.warn("[M-PESA receipt] Late receipt callback did not match independently verified transaction evidence.", {
        ledger, paymentId: payment.id, reason: evidence.valid ? "Receipt metadata mismatch." : evidence.reason,
      });
      return;
    }
  } catch (error) {
    console.warn("[M-PESA receipt] Could not independently verify late receipt callback; receipt was not backfilled.", {
      ledger, paymentId: payment.id, reason: error instanceof Error ? error.message.slice(0, 240) : "Unknown verification error",
    });
    return;
  }

  const { error } = await db.from(LEDGER_TABLES[ledger])
    .update({ mpesa_receipt: receipt, updated_at: new Date().toISOString() })
    .eq("id", payment.id).eq("status", "paid").is("mpesa_receipt", null);
  if (error) console.error("[M-PESA receipt] Verified receipt backfill failed.", { ledger, paymentId: payment.id, databaseCode: error.code ?? "unknown" });
}

/** Asks Safaricom about a pending attempt, so a lost callback cannot leave it pending forever. */
export async function reconcilePayment(ledger: PaymentLedger, paymentId: string) {
  const table = LEDGER_TABLES[ledger];
  const { data: payment } = await db.from(table).select("*").eq("id", paymentId).maybeSingle();
  if (!payment) return;
  if (payment.status === "paid") {
    if (ledger === "print") {
      await sendPrintReceipt(payment, payment.mpesa_receipt ?? null);
    } else {
      await syncPaidPaymentState(ledger, payment);
      if (ledger === "project") await sendVerifiedPaymentReceipt(payment);
    }
    return;
  }
  if (!shouldReconcilePendingPayment(payment)) return;
  const touch = (extra: Record<string, unknown> = {}) =>
    db.from(table).update({ ...extra, updated_at: new Date().toISOString() }).eq("id", payment.id).eq("status", "pending");
  try {
    const result = await verifyStkPayment(String(payment.checkout_request_id), payment.merchant_request_id);
    if (isTerminalSafaricomFailure(result.ResultCode)) await failPayment(ledger, payment, result);
    else if (canSettleFromQuery(payment, result.ResultCode)) await settlePayment(ledger, payment, null);
    else await touch();
  } catch (error) {
    // A query outage is not proof of failure: keep the retry lock and record why.
    console.warn("[M-PESA reconcile] Status check failed.", { ledger, paymentId: payment.id, reason: error instanceof Error ? error.message.slice(0, 240) : "Unknown reconciliation error" });
    await touch({ result_description: error instanceof Error ? error.message.slice(0, 500) : "Status check failed" });
  }
}

export async function handleStkCallback(payload: any) {
  const parsedCallback = parseStkCallback(payload);
  if (!parsedCallback) {
    console.warn("[M-PESA callback] Ignored malformed callback envelope; no checkout request ID was available.");
    return;
  }
  const callback = payload?.Body?.stkCallback;
  const checkoutId = parsedCallback.checkoutRequestId;
  const { data: quickOfferPayment, error: quickOfferError } = await db.from("custom_offer_sale_payments").select("*").eq("checkout_request_id", checkoutId).maybeSingle();
  if (quickOfferError) console.error("[CUSTOM OFFER STK] Could not inspect quick-checkout payment ledger.", { databaseCode: quickOfferError.code ?? "unknown" });
  if (quickOfferPayment) {
    if (quickOfferPayment.status === "paid") {
      await syncPaidPaymentState("sale", quickOfferPayment);
      return backfillReceipt("sale", quickOfferPayment, callback);
    }
    if (quickOfferPayment.status !== "pending") return;
    let verifiedQuickOffer: Awaited<ReturnType<typeof verifyStkPayment>>;
    try {
      verifiedQuickOffer = await verifyStkPayment(checkoutId, quickOfferPayment.merchant_request_id);
    } catch (error) {
      console.error("[CUSTOM OFFER STK] Safaricom status query failed.", { reason: error instanceof Error ? error.message.slice(0, 240) : "Unknown Daraja error" });
      throw error;
    }
    if (isTerminalSafaricomFailure(verifiedQuickOffer.ResultCode)) {
      await failPayment("sale", quickOfferPayment, verifiedQuickOffer);
      return;
    }
    const evidence = validateSuccessfulStkEvidence({
      checkoutRequestId: checkoutId,
      merchantRequestId: quickOfferPayment.merchant_request_id,
      amount: Number(quickOfferPayment.amount),
      phone: String(quickOfferPayment.phone),
    }, parsedCallback, verifiedQuickOffer);
    if (!evidence.valid) {
      console.warn("[CUSTOM OFFER STK] Verified transaction evidence did not match the pending payment.", { paymentId: quickOfferPayment.id, reason: evidence.reason });
      await db.from("custom_offer_sale_payments").update({ result_description: evidence.reason, updated_at: new Date().toISOString() }).eq("id", quickOfferPayment.id).eq("status", "pending");
      return;
    }
    await settlePayment("sale", quickOfferPayment, evidence.receipt);
    return;
  }
  const { data: payment, error } = await db.from("project_payments").select("*").eq("checkout_request_id", checkoutId).maybeSingle();
  if (error) return;
  if (!payment) {
    const { data: printPayment, error: printError } = await db.from("print_order_payments").select("*").eq("checkout_request_id", checkoutId).maybeSingle();
    if (printError || !printPayment) {
      const { data: offerPayment, error: offerError } = await db.from("custom_offer_payments").select("*").eq("checkout_request_id", checkoutId).maybeSingle();
      if (offerError || !offerPayment) return;
      if (offerPayment.status === "paid") {
        await syncPaidPaymentState("offer", offerPayment);
        return backfillReceipt("offer", offerPayment, callback);
      }
      if (offerPayment.status !== "pending") return;
      const verifiedOfferPayment = await verifyStkPayment(checkoutId, offerPayment.merchant_request_id);
      if (isTerminalSafaricomFailure(verifiedOfferPayment.ResultCode)) {
        await failPayment("offer", offerPayment, verifiedOfferPayment);
        return;
      }
      const evidence = validateSuccessfulStkEvidence({
        checkoutRequestId: checkoutId,
        merchantRequestId: offerPayment.merchant_request_id,
        amount: Number(offerPayment.amount),
        phone: String(offerPayment.phone),
      }, parsedCallback, verifiedOfferPayment);
      if (!evidence.valid) {
        console.warn("[CUSTOM OFFER PAYMENT] Verified transaction evidence did not match the pending payment.", { paymentId: offerPayment.id, reason: evidence.reason });
        await db.from("custom_offer_payments").update({ result_description: evidence.reason, updated_at: new Date().toISOString() }).eq("id", offerPayment.id).eq("status", "pending");
        return;
      }
      await settlePayment("offer", offerPayment, evidence.receipt);
      return;
    }
    if (printPayment.status === "paid") {
      await sendPrintReceipt(printPayment, printPayment.mpesa_receipt ?? parsedCallback.metadata.receipt ?? null);
      return backfillReceipt("print", printPayment, callback);
    }
    if (printPayment.status !== "pending") return;
    if (parsedCallback.merchantRequestId && printPayment.merchant_request_id &&
        parsedCallback.merchantRequestId !== printPayment.merchant_request_id) {
      console.warn("[M-PESA callback] Merchant request ID mismatch; payment left pending.", { ledger: "print", paymentId: printPayment.id });
      return;
    }
    let verified: Awaited<ReturnType<typeof verifyStkPayment>>;
    try {
      verified = await verifyStkPayment(checkoutId, printPayment.merchant_request_id);
    } catch (verificationError) {
      console.warn("[M-PESA callback] Independent Daraja verification unavailable; reconciliation remains responsible for this payment.", {
        ledger: "print",
        paymentId: printPayment.id,
        reason: verificationError instanceof Error ? verificationError.message.slice(0, 240) : "Daraja query failed",
      });
      return;
    }
    if (String(verified.ResultCode) !== "0") {
      if (isTerminalSafaricomFailure(verified.ResultCode)) await failPayment("print", printPayment, verified);
      return;
    }
    const evidence = validateSuccessfulStkEvidence({
      checkoutRequestId: checkoutId,
      merchantRequestId: printPayment.merchant_request_id,
      amount: Number(printPayment.amount),
      phone: printPayment.phone,
    }, parsedCallback, verified);
    if (!evidence.valid) {
      console.warn("[M-PESA callback] Verified transaction metadata did not match the pending payment.", {
        ledger: "print",
        paymentId: printPayment.id,
        reason: evidence.reason,
      });
      await db.from("print_order_payments").update({
        result_description: evidence.reason,
        updated_at: new Date().toISOString(),
      }).eq("id", printPayment.id).eq("status", "pending");
      return;
    }
    await settlePayment("print", printPayment, evidence.receipt);
    return;
  }
  if (payment.status === "paid") {
    // Re-run idempotent project-state synchronization if an earlier settlement
    // was interrupted after the payment ledger transitioned to paid.
    await syncPaidPaymentState("project", payment);
    await sendVerifiedPaymentReceipt(payment);
    // A later callback may backfill a missing receipt code.
    if (!payment.mpesa_receipt) return backfillReceipt("project", payment, callback);
    return;
  }
  if (payment.status !== "pending") return;
  const verified = await verifyStkPayment(checkoutId, payment.merchant_request_id);
  if (isTerminalSafaricomFailure(verified.ResultCode)) {
    await failPayment("project", payment, verified);
    return;
  }
  const evidence = validateSuccessfulStkEvidence({
    checkoutRequestId: checkoutId,
    merchantRequestId: payment.merchant_request_id,
    amount: Number(payment.amount),
    phone: String(payment.phone),
  }, parsedCallback, verified);
  if (!evidence.valid) {
    console.warn("[M-PESA callback] Verified project payment evidence did not match the pending payment.", { paymentId: payment.id, reason: evidence.reason });
    await db.from("project_payments").update({ result_description: evidence.reason, updated_at: new Date().toISOString() }).eq("id", payment.id).eq("status", "pending");
    return;
  }
  await settlePayment("project", payment, evidence.receipt);
}
