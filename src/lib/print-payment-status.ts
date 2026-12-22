export const SAFARICOM_RECONCILIATION_INTERVAL_MS = 30_000;
export const SAFARICOM_RECONCILIATION_MAX_INTERVAL_MS = 15 * 60_000;

type PendingPayment = {
  status?: string | null;
  checkout_request_id?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
};

/** Increase retry spacing for older unresolved prompts to avoid repeatedly hitting Daraja during outages. */
export function reconciliationIntervalForPayment(payment: PendingPayment, now = Date.now()): number {
  const created = Date.parse(payment.created_at || "");
  if (!Number.isFinite(created)) return SAFARICOM_RECONCILIATION_INTERVAL_MS;
  const age = Math.max(0, now - created);
  if (age < 2 * 60_000) return SAFARICOM_RECONCILIATION_INTERVAL_MS;
  if (age < 10 * 60_000) return 60_000;
  if (age < 20 * 60_000) return 5 * 60_000;
  return SAFARICOM_RECONCILIATION_MAX_INTERVAL_MS;
}

/** Query Daraja periodically while a payment is pending; browser polling alone is not Safaricom verification. */
export function shouldReconcilePendingPayment(payment: PendingPayment, now = Date.now()): boolean {
  if (payment.status !== "pending" || !payment.checkout_request_id) return false;
  const timestamp = Date.parse(payment.updated_at || payment.created_at || "");
  return Number.isFinite(timestamp) && now - timestamp >= reconciliationIntervalForPayment(payment, now);
}

/** Give the asynchronous callback up to 60 seconds to arrive; then a successful Daraja query can settle it. */
export const CALLBACK_GRACE_MS = 60_000;

/** Daraja answers 4999 while the customer can still complete the prompt, so it is not a failure. */
export function isTerminalSafaricomFailure(resultCode: string | number | undefined | null): boolean {
  return resultCode !== undefined && resultCode !== null && !["0", "4999"].includes(String(resultCode));
}

export function isOverdue(payment: PendingPayment, now = Date.now()): boolean {
  const created = Date.parse(payment.created_at || "");
  return Number.isFinite(created) && now - created >= CALLBACK_GRACE_MS;
}

/** A successful authenticated Daraja query settles a payment if its callback has not arrived within the grace period. */
export function canSettleFromQuery(payment: PendingPayment, resultCode: string | number | undefined | null, now = Date.now()): boolean {
  return String(resultCode) === "0" && isOverdue(payment, now);
}

export const OVERDUE_PAYMENT_MESSAGE =
  "Safaricom has not sent its final callback yet. We are still checking the transaction securely. Do not pay again. If money was deducted, contact Muchera with your order number and the M-Pesa code.";
