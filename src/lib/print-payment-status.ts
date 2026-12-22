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

/** A non-zero Daraja query result is a terminal failure; zero still awaits the signed callback receipt. */
export function isTerminalSafaricomFailure(resultCode: string | number | undefined | null): boolean {
  return resultCode !== undefined && resultCode !== null && String(resultCode) !== "0";
}
