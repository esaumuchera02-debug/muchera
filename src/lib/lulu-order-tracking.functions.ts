import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { hashOrderAccessToken } from "@/lib/print-order-access";

const inputSchema = z.object({
  orderId: z.string().uuid(),
  token: z.string().uuid(),
});

/**
 * Guest order lookup is a capability-based read: the customer must possess
 * the random token delivered in their confirmation email. An order number,
 * email address or phone number alone is never sufficient.
 */
export const getGuestPrintOrderChatStatus = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data }) => {
    const tokenHash = await hashOrderAccessToken(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: order, error } = await db.from("print_orders")
      .select("id,order_number,status,total_amount,fulfilment_method,turnaround,created_at,updated_at,paid_at,status_token_hash")
      .eq("id", data.orderId)
      .eq("status_token_hash", tokenHash)
      .maybeSingle();

    if (error || !order) return null;

    const { data: payment } = await db.from("print_order_payments")
      .select("status,mpesa_receipt,updated_at")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // Deliberately omit customer details, delivery address, artwork, notes,
    // payment phone, provider payloads and internal studio information.
    return {
      reference: order.order_number,
      status: order.status,
      amountKes: Number(order.total_amount),
      fulfilmentMethod: order.fulfilment_method,
      turnaround: order.turnaround,
      createdAt: order.created_at,
      updatedAt: payment?.updated_at ?? order.updated_at ?? order.created_at,
      paidAt: order.paid_at,
      paymentStatus: payment?.status ?? (order.paid_at ? "paid" : order.status === "payment_failed" ? "failed" : "pending"),
      receiptNumber: payment?.status === "paid" ? payment.mpesa_receipt ?? null : null,
    };
  });
