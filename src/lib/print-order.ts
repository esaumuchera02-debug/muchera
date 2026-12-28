import { bannerTerms, servicePrices } from "./service-prices";
import { bulkEstimate, type BulkJob } from "./bulk-calculator";
import { contact } from "./site";
export type PrintArtworkFile = { path: string; reservationToken?: string; name: string; size: number; type: string; documentId?: string };
export type PrintOrder = { bulkDetails?: { job: BulkJob; sides: 1 | 2 }; artworkFiles?: PrintArtworkFile[]; slug: string; name: string; quantity: number; unit: string; selections: Record<string, string>; laminate: boolean; speed: string; delivery: string; artwork: string; notes: string; width: string; height: string };
export function orderEstimate(order: PrintOrder) {
  if (order.bulkDetails) {
    const bulk = bulkEstimate(order.bulkDetails.job, order.bulkDetails.sides);
    if (!bulk?.bindingAllowed) return { rate: undefined, base: null, laminate: 0, design: 0, subtotal: null, rush: null, total: null };
    return { rate: { label: "Bulk print", amount: bulk.unitRate + bulk.paperExtra, unit: "printed side" }, base: bulk.printing, laminate: 0, design: 0, subtotal: bulk.total, rush: order.speed === "Rush" ? 300 : 0, total: bulk.total + (order.speed === "Rush" ? 300 : 0) };
  }
  const price = servicePrices[order.slug];
  const photoFormat = order.selections["Photo format"] ?? "Standard photo print";
  const photoMount = order.selections["Photo mounting"] ?? "No mounting";
  const photoNeedsQuote = order.slug === "photo-printing" && (["Polaroid-style print", "Retro photo strip", "Wallet-size prints", "Photo collage", "Large photo enlargement"].includes(photoFormat) || ["Custom mount (quote)", "Photo framing (custom quote)"].includes(photoMount));
  const photoMountFees: Record<string, number> = { "A5 mount": 400, "A4 mount": 600, "A3 mount": 1000, "A4 frame": 750, "A3 frame": 1500 };
  const photoMountFee = order.slug === "photo-printing" ? (photoMountFees[photoMount] ?? 0) : 0;
  const photoRate = order.slug === "photo-printing" ? price?.options.find(p => p.label === (order.selections["Photo size"] ?? "4 × 6 inch")) : undefined;
  const rate = photoNeedsQuote || (order.slug === "flyer-printing" && order.selections['Type'] === "Posters") ? undefined : photoRate ?? price?.options.find(p => p.label === (order.selections['Print colour'] ?? order.selections['Copy colour'] ?? order.selections['Size'] ?? order.selections['Photo format'])) ?? price?.options[0];
  const quantity = Number.isInteger(order.quantity) && order.quantity > 0 ? order.quantity : 0;
  const base = rate ? (rate.amount + photoMountFee) * quantity : null;
  const laminate = order.laminate ? (price?.addOn ?? 0) * quantity : 0;
  const design = order.slug === "roll-up-banner-printing" && order.artwork === "I need design assistance" ? bannerTerms.designFee : order.artwork === "Need artwork/design" ? 500 : 0;
  const subtotal = base === null ? null : base + laminate + design;
  const rush = subtotal === null ? null : order.speed === "Rush" ? 300 : 0;
  const artworkNeedsQuote = order.artwork === "Need artwork/design";
  return { rate, base, laminate, design, subtotal, rush, total: artworkNeedsQuote || subtotal === null || rush === null ? null : subtotal + rush };
}
export function orderWhatsApp(order: PrintOrder) {
  const estimate = orderEstimate(order);
  const lines = ["Order — MUCHERA ORIGIN", `Service: ${order.name}`, `Quantity: ${order.quantity} ${order.unit}`, ...Object.entries(order.selections).map(([k,v])=>`${k}: ${v}`), ...(order.width || order.height ? [`Size: ${order.width || "?"} × ${order.height || "?"} cm`] : []), `Lamination: ${order.laminate ? "Yes" : "No"}`, `Turnaround: ${order.speed}`, `Delivery: ${order.delivery}`, `Artwork: ${order.artwork}`, ...(order.artwork === "Need artwork/design" ? ["Artwork/design starts at KES 500. Complex designs may cost more after assessment; please confirm the final design fee before work begins."] : []), ...(order.notes ? [`Notes: ${order.notes}`] : []), `Estimated total: ${estimate.total === null ? "Confirmed on WhatsApp" : `KES ${estimate.total.toLocaleString("en-KE")}`}`, "Please confirm final pricing, including any binding, design or delivery fees, before starting."];
  if (order.slug === "roll-up-banner-printing") {
    lines.splice(3, 0, "Includes: stand, printed material and carry bag", "Quick and easy setup", "Same-day printing", `Design: ${estimate.design ? `KES ${estimate.design.toLocaleString("en-KE")}` : "Customer-supplied artwork"}`, ...(order.speed === "Rush" ? ["Rush fee: please confirm", `Printing and design subtotal: KES ${(estimate.subtotal ?? 0).toLocaleString("en-KE")}`] : []));
  }
  return `${contact.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
}