import { siteOrigin } from "./seo";

/** Order numbers look like MOR-261217-ABC123 (date plus six random characters). */
export const ORDER_NUMBER_PATTERN = /^MOR-\d{6}-[A-Z0-9]{6}$/;

export const normalizeOrderNumber = (value: string) => value.replace(/\s+/g, "").toUpperCase();

export const matchesOrderEmail = (stored: unknown, provided: unknown) => {
  if (typeof stored !== "string" || typeof provided !== "string") return false;
  const a = stored.trim().toLowerCase();
  const b = provided.trim().toLowerCase();
  return a.length > 0 && a === b;
};

/** Link to the public tracking page. Pass the access token only where the customer already holds it. */
export function trackingUrl(orderNumber: string, token?: string) {
  const params = new URLSearchParams({ order: orderNumber });
  if (token) params.set("token", token);
  return `${siteOrigin}/track?${params.toString()}`;
}

export type TrackedOrder = {
  orderNumber: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  fulfilment: "delivery" | "pickup";
  turnaround: string;
  preferredDate: string | null;
  total: number;
  artworkCount: number;
  items: { name: string; quantity: number; unit: string }[];
};

/** Reduces a database row to what a customer may see. Never copies email, phone, address or payment details. */
export function toTrackedOrder(row: Record<string, unknown>): TrackedOrder {
  const items = Array.isArray(row["items"]) ? row["items"] : [];
  const artwork = Array.isArray(row["artwork_files"]) ? row["artwork_files"] : [];
  return {
    orderNumber: String(row["order_number"] ?? ""),
    status: String(row["status"] ?? ""),
    createdAt: String(row["created_at"] ?? ""),
    updatedAt: String(row["updated_at"] ?? ""),
    fulfilment: row["fulfilment_method"] === "delivery" ? "delivery" : "pickup",
    turnaround: String(row["turnaround"] ?? "Standard"),
    preferredDate: typeof row["preferred_date"] === "string" ? row["preferred_date"] : null,
    total: Number(row["total_amount"] ?? 0),
    artworkCount: artwork.length,
    items: items.map((item: any) => ({ name: String(item?.name ?? ""), quantity: Number(item?.quantity ?? 0), unit: String(item?.unit ?? "") })),
  };
}

export type TrackingStepState = "done" | "current" | "todo";
export type TrackingProgress = {
  tone: "progress" | "attention" | "done" | "cancelled";
  headline: string;
  detail: string;
  steps: { label: string; state: TrackingStepState }[];
};

/** Statuses after which nothing further will change, so the page can stop refreshing. */
export const isFinalOrderStatus = (status: string) => status === "completed" || status === "cancelled";

export function trackingProgress(status: string, fulfilment: "delivery" | "pickup"): TrackingProgress {
  const readyLabel = fulfilment === "delivery" ? "Ready for delivery" : "Ready for collection";
  const labels = ["Order placed", "Payment confirmed", "In production", readyLabel, "Completed"];
  // The step the order is currently waiting on; 5 means every step is done.
  const current: Record<string, number> = { awaiting_payment: 1, payment_pending: 1, payment_failed: 1, paid: 2, processing: 2, ready: 3, completed: 5 };
  const steps = (index: number) => labels.map((label, i) => ({ label, state: (i < index ? "done" : i === index ? "current" : "todo") as TrackingStepState }));

  switch (status) {
    case "awaiting_payment":
      return { tone: "attention", headline: "Waiting for payment", detail: "Your order is saved but not paid yet. Message us if you need help completing the M-Pesa payment.", steps: steps(current[status]!) };
    case "payment_pending":
      return { tone: "progress", headline: "Waiting for M-Pesa confirmation", detail: "Safaricom hasn't confirmed the payment yet. If the prompt is still on your phone, enter your M-Pesa PIN.", steps: steps(current[status]!) };
    case "payment_failed":
      return { tone: "attention", headline: "Payment not completed", detail: "The M-Pesa payment didn't go through. Message us and we'll help you pay for this same order.", steps: steps(current[status]!) };
    case "paid":
      return { tone: "progress", headline: "Payment confirmed", detail: "Thank you. The studio will start on your order shortly.", steps: steps(current[status]!) };
    case "processing":
      return { tone: "progress", headline: "In production", detail: "Your order is being prepared.", steps: steps(current[status]!) };
    case "ready":
      return {
        tone: "done",
        headline: readyLabel,
        detail: fulfilment === "delivery" ? "Your order is ready. The studio will arrange delivery with you." : "Your order is ready at our Ngara studio.",
        steps: steps(current[status]!),
      };
    case "completed":
      return { tone: "done", headline: "Completed", detail: "Thank you for choosing Muchera Origin.", steps: steps(current[status]!) };
    case "cancelled":
      return { tone: "cancelled", headline: "Order cancelled", detail: "This order was cancelled before production. Contact the studio if you need help.", steps: [] };
    default:
      return { tone: "progress", headline: "Order received", detail: "We have your order. Check back soon for an update.", steps: steps(1) };
  }
}
