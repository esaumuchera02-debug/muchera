function exactEmailPattern(email: string) { return email.replace(/[\\%_]/g, "\\$&"); }

export async function assertPrintDiscountAvailable(db: any, email: string) {
  const { data: priorPaidOrder, error: priorOrderError } = await db.from("print_orders")
    .select("id").ilike("customer_email", exactEmailPattern(email)).in("status", ["paid", "processing", "ready", "completed"]).limit(1).maybeSingle();
  if (priorOrderError) throw new Error("We couldn't check welcome-offer eligibility. Please try again.");
  if (priorPaidOrder) throw new Error("We could not verify welcome-offer eligibility for this email. Check the details or contact Muchera for help.");
  const { data: redemption, error } = await db.from("print_discount_redemptions")
    .select("email,order_id,reserved_until,redeemed_at").eq("email", email).maybeSingle();
  if (error) throw new Error("We couldn't check welcome-offer eligibility. Please try again.");
  if (!redemption) return;
  const { data: order, error: orderError } = await db.from("print_orders").select("status").eq("id", redemption.order_id).maybeSingle();
  if (orderError) throw new Error("We couldn't check welcome-offer eligibility. Please try again.");
  const alreadyPaid = redemption.redeemed_at || ["paid", "processing", "ready", "completed"].includes(String(order?.status ?? ""));
  if (alreadyPaid) {
    throw new Error("We could not verify welcome-offer eligibility for this email. Check the details or contact Muchera for help.");
  }
  if (new Date(redemption.reserved_until).getTime() > Date.now()) {
    throw new Error("We could not verify welcome-offer eligibility for this email. Check the details or contact Muchera for help.");
  }
  // Eligibility reads never alter another checkout's reservation or settled history.
  // Expired reservations are replaced atomically by finalize_print_order_checkout.
}
