import { servicePrices } from "./service-prices";
import { contact } from "./site";
export type PrintOrder = { slug: string; name: string; quantity: number; unit: string; selections: Record<string, string>; laminate: boolean; speed: string; delivery: string; artwork: string; notes: string; width: string; height: string };
export function orderEstimate(order: PrintOrder) {
  const price = servicePrices[order.slug];
  const rate = order.slug === "flyer-printing" && order.selections['Type'] === "Posters" ? undefined : price?.options.find(p => p.label === (order.selections['Print colour'] ?? order.selections['Copy colour'] ?? order.selections['Size'])) ?? price?.options[0];
  const quantity = Number.isInteger(order.quantity) && order.quantity > 0 ? order.quantity : 0;
  const base = rate ? rate.amount * quantity : null;
  const laminate = order.laminate ? (price?.addOn ?? 0) * quantity : 0;
  const subtotal = base === null ? null : base + laminate;
  const rush = subtotal === null ? null : order.speed === "Rush" ? Math.max(300, Math.round(subtotal * .3)) : order.speed === "Express" ? Math.max(150, Math.round(subtotal * .15)) : 0;
  return { rate, base, laminate, subtotal, rush, total: subtotal === null ? null : subtotal + (rush ?? 0) };
}
export function orderWhatsApp(order: PrintOrder) {
  const estimate = orderEstimate(order);
  const lines = ["Order — MUCHERA ORIGIN", `Service: ${order.name}`, `Quantity: ${order.quantity} ${order.unit}`, ...Object.entries(order.selections).map(([k,v])=>`${k}: ${v}`), ...(order.width || order.height ? [`Size: ${order.width || "?"} × ${order.height || "?"} cm`] : []), `Lamination: ${order.laminate ? "Yes" : "No"}`, `Turnaround: ${order.speed}`, `Delivery: ${order.delivery}`, `Artwork: ${order.artwork}`, ...(order.notes ? [`Notes: ${order.notes}`] : []), `Estimated total: ${estimate.total === null ? "Confirmed on WhatsApp" : `KES ${estimate.total.toLocaleString("en-KE")}`}`, "Please confirm final pricing, including any binding, design or delivery fees, before starting."];
  return `${contact.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
}