import { supabaseAdmin } from "@/integrations/supabase/client.server";
const db = supabaseAdmin as any;

type DarajaToken = { access_token: string };
type StkResult = { ResponseCode?: string; ResponseDescription?: string; MerchantRequestID?: string; CheckoutRequestID?: string; errorMessage?: string };

function config() {
  const env = process.env.MPESA_ENV === "sandbox" ? "sandbox" : "production";
  const root = env === "sandbox" ? "https://sandbox.safaricom.co.ke" : "https://api.safaricom.co.ke";
  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
  const shortcode = process.env.MPESA_SHORTCODE;
  const tillNumber = process.env.MPESA_TILL_NUMBER;
  const passkey = process.env.MPESA_PASSKEY;
  const transactionType = process.env.MPESA_TRANSACTION_TYPE || "CustomerPayBillOnline";
  const callbackUrl = process.env.MPESA_CALLBACK_URL || "https://muchera.co.ke/api/mpesa/callback";
  if (!consumerKey || !consumerSecret || !shortcode || !passkey) throw new Error("M-PESA credentials are not fully configured in Lovable Cloud secrets.");
  if (transactionType === "CustomerBuyGoodsOnline" && !tillNumber) throw new Error("MPESA_TILL_NUMBER is required for Buy Goods STK Push.");
  if (transactionType !== "CustomerPayBillOnline" && transactionType !== "CustomerBuyGoodsOnline") throw new Error("MPESA_TRANSACTION_TYPE must be CustomerPayBillOnline or CustomerBuyGoodsOnline.");
  if (!callbackUrl.startsWith("https://")) throw new Error("The M-PESA callback URL must use HTTPS.");
  return { root, consumerKey, consumerSecret, shortcode, tillNumber, passkey, callbackUrl, transactionType };
}

async function accessToken() {
  const c = config();
  const auth = btoa(`${c.consumerKey}:${c.consumerSecret}`);
  const response = await fetch(`${c.root}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${auth}` } });
  const data = await response.json() as DarajaToken & { errorMessage?: string };
  if (!response.ok || !data.access_token) throw new Error(data.errorMessage || "Could not authenticate with M-PESA.");
  return data.access_token;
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
  const c = config();
  const token = await accessToken();
  const timestamp = darajaTimestamp();
  const response = await fetch(`${c.root}/mpesa/stkpush/v1/processrequest`, {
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
  const data = await response.json() as StkResult;
  if (!response.ok || data.ResponseCode !== "0" || !data.CheckoutRequestID || !data.MerchantRequestID) throw new Error(data.errorMessage || data.ResponseDescription || "Safaricom did not accept the STK request.");
  return data;
}

export async function verifyStkPayment(checkoutRequestId: string) {
  const c = config();
  const token = await accessToken();
  const timestamp = darajaTimestamp();
  const response = await fetch(`${c.root}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: c.shortcode,
      Password: password(c.shortcode, c.passkey, timestamp),
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
  });
  const data = await response.json() as { ResultCode?: string | number; ResultDesc?: string; CheckoutRequestID?: string };
  if (!response.ok || data.CheckoutRequestID !== checkoutRequestId) throw new Error("M-PESA transaction status could not be verified.");
  return data;
}

export async function handleStkCallback(payload: any) {
  const callback = payload?.Body?.stkCallback;
  const checkoutId = callback?.CheckoutRequestID;
  if (typeof checkoutId !== "string") return;
  const { data: payment, error } = await db.from("project_payments").select("*").eq("checkout_request_id", checkoutId).maybeSingle();
  if (error || !payment || payment.status !== "pending") return;
  if (String(callback.MerchantRequestID ?? "") !== String(payment.merchant_request_id ?? "")) return;
  if (String(callback.ResultCode) !== "0") {
    await db.from("project_payments").update({ status: "failed", result_code: String(callback.ResultCode ?? ""), result_description: String(callback.ResultDesc ?? "Payment was not completed"), updated_at: new Date().toISOString() }).eq("id", payment.id).eq("status", "pending");
    return;
  }
  const verified = await verifyStkPayment(checkoutId);
  if (String(verified.ResultCode) !== "0") return;
  const items = callback.CallbackMetadata?.Item ?? [];
  const field = (name: string) => items.find((item: any) => item.Name === name)?.Value;
  const amount = Number(field("Amount"));
  const phone = String(field("PhoneNumber") ?? "");
  const receipt = String(field("MpesaReceiptNumber") ?? "");
  if (!receipt || amount !== Number(payment.amount) || phone !== payment.phone) return;
  const { data: updated, error: updateError } = await db.from("project_payments").update({
    status: "paid", mpesa_receipt: receipt, result_code: "0", result_description: "Payment confirmed by Safaricom STK query", paid_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }).eq("id", payment.id).eq("status", "pending").select("id").maybeSingle();
  if (updateError || !updated) return;
  await db.from("client_projects").update({ payment_stage: payment.payment_type === "balance" ? "settled" : payment.payment_type === "full" ? "settled" : "funded" }).eq("id", payment.project_id);
}
