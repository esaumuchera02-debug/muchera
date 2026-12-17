import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { verifyOrderAccessToken } from "./print-order-access";
import { ORDER_NUMBER_PATTERN, matchesOrderEmail, normalizeOrderNumber, toTrackedOrder } from "./print-order-tracking";

const lookupSchema = z.object({
  order: z.string().max(60),
  token: z.string().max(60).optional(),
  email: z.string().max(254).optional(),
});

// One message for every failure so the page never reveals whether an order number exists.
const NOT_FOUND = "We couldn't find an order with those details. Check the order number and the email address used at checkout.";

/**
 * Public order tracking. A customer proves access either with the private link from checkout or
 * their confirmation email (order number + access token), or with the order number plus the email
 * address on the order. Only status, items and totals are returned: never contact or delivery details.
 */
export const lookupPrintOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => lookupSchema.parse(input))
  .handler(async ({ data }) => {
    const orderNumber = normalizeOrderNumber(data.order);
    if (!ORDER_NUMBER_PATTERN.test(orderNumber)) throw new Error(NOT_FOUND);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: row, error } = await db.from("print_orders")
      .select("order_number,status,created_at,updated_at,fulfilment_method,turnaround,preferred_date,total_amount,items,artwork_files,customer_email,status_token_hash")
      .eq("order_number", orderNumber).maybeSingle();
    if (error || !row) throw new Error(NOT_FOUND);
    const tokenOk = data.token && row.status_token_hash ? await verifyOrderAccessToken(data.token, row.status_token_hash) : false;
    const emailOk = data.email ? matchesOrderEmail(row.customer_email, data.email) : false;
    if (!tokenOk && !emailOk) throw new Error(NOT_FOUND);
    return toTrackedOrder(row);
  });
