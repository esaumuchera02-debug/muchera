export const SAFARICOM_RECONCILIATION_INTERVAL_MS = 45_000;

type PendingPayment = {
  status?: string | null;
  checkout_request_id?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
};

/** Only query Daraja for an outstanding attempt after its last status check is stale. */
export function shouldReconcilePendingPayment(payment: PendingPayment, now = Date.now()): boolean {
  if (payment.status !== "pending" || !payment.checkout_request_id) return false;
  const timestamp = Date.parse(payment.updated_at || payment.created_at || "");
  return Number.isFinite(timestamp) && now - timestamp >= SAFARICOM_RECONCILIATION_INTERVAL_MS;
}

/** How long to wait for the callback (which carries the receipt) before trusting the status query alone. */
export const CALLBACK_GRACE_MS = 2 * 60_000;

/** Daraja answers 4999 while the customer can still complete the prompt, so it is not a failure. */
export function isTerminalSafaricomFailure(resultCode: string | number | undefined | null): boolean {
  return resultCode !== undefined && resultCode !== null && !["0", "4999"].includes(String(resultCode));
}

export function isOverdue(payment: PendingPayment, now = Date.now()): boolean {
  const created = Date.parse(payment.created_at || "");
  return Number.isFinite(created) && now - created >= CALLBACK_GRACE_MS;
}

/** A successful query settles the payment only once the callback is overdue. */
export function canSettleFromQuery(payment: PendingPayment, resultCode: string | number | undefined | null, now = Date.now()): boolean {
  return String(resultCode) === "0" && isOverdue(payment, now);
}

export const OVERDUE_PAYMENT_MESSAGE =
  "We haven't received Safaricom's confirmation yet. Do not pay again. Check your M-Pesa messages, and if money was deducted, contact Muchera with your order number and the M-Pesa code.";
