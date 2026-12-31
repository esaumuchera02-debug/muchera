// Caps how often one phone number can be sent an M-PESA prompt, across orders, invoices and offers.
export const MAX_PROMPTS_PER_PHONE_PER_HOUR = 5;
const PAYMENT_TABLES = ["print_order_payments", "project_payments", "custom_offer_payments", "custom_offer_sale_payments"] as const;

export async function assertPhonePromptAllowance(db: any, phone: string): Promise<void> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const results = await Promise.all(PAYMENT_TABLES.map(table =>
    db.from(table).select("id", { count: "exact", head: true }).eq("phone", phone).gte("created_at", since),
  ));
  if (results.some(result => result.error)) throw new Error("We could not check recent M-PESA prompts. Please try again shortly.");
  const total = results.reduce((sum, result) => sum + (result.count ?? 0), 0);
  if (total >= MAX_PROMPTS_PER_PHONE_PER_HOUR) throw new Error("Too many M-PESA prompts were sent to this number. Please wait an hour or contact Muchera.");
}
