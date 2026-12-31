/** Whether new money may still be collected for a custom offer. */
export function isOfferPayable(offer: { status: string; expires_at: string | null }, now = Date.now()): boolean {
  if (!["accepted", "partially_paid"].includes(offer.status)) return false;
  return !offer.expires_at || new Date(offer.expires_at).getTime() > now;
}
