import { bulkEstimate, bulkQuote, type BulkJob } from "./bulk-calculator";
import { contact } from "./site";

export type BulkSelection = { job: BulkJob; sides: 1 | 2 };
export type BulkFulfilment = { speed: string; delivery: string; artwork: string };
export function bulkOrderEstimate(selection: BulkSelection, fulfilment: BulkFulfilment) {
  const result = bulkEstimate(selection.job, selection.sides);
  if (!result?.bindingAllowed || (fulfilment.speed === "Rush" && fulfilment.delivery === "Outside Nairobi")) return null;
  const rush = fulfilment.speed === "Rush" ? Math.max(300, Math.round(result.total * .3)) : fulfilment.speed === "Express" ? Math.max(150, Math.round(result.total * .15)) : 0;
  return { ...result, rush, total: result.total + rush };
}
export function bulkOrderQuote(selection: BulkSelection, service: string, fulfilment: BulkFulfilment) {
  if (fulfilment.speed === "Rush" && fulfilment.delivery === "Outside Nairobi") return null;
  const quote = bulkQuote(selection.job, selection.sides, service);
  if (!quote) return null;
  const result = bulkOrderEstimate(selection, fulfilment);
  const isQuoteOnly = selection.job.size === "A3";
  if (!result && !isQuoteOnly) return null;
  const lines = quote.split("\n").filter(line => !line.startsWith("Estimated total:") && !line.startsWith("Final price:") && !line.startsWith("Please confirm"));
  if (isQuoteOnly) {
    return `${lines.join("\n")}\nTurnaround: ${fulfilment.speed}\nDelivery: ${fulfilment.delivery}\nArtwork: ${fulfilment.artwork}\nFinal price: Please quote\nPlease confirm A3 production, finishing, turnaround and delivery charges before printing.`;
  }
  return `${lines.join("\n")}\nTurnaround: ${fulfilment.speed}\nTurnaround fee: ${result!.rush > 0 ? `KES ${result!.rush}` : "No extra charge"}\nDelivery: ${fulfilment.delivery}\nArtwork: ${fulfilment.artwork}\nEstimated total: KES ${result!.total}\nPlease confirm final pricing and any delivery or design fees before printing.`;
}
export function bulkOrderWhatsApp(selection: BulkSelection, service: string, fulfilment: BulkFulfilment) {
  const quote = bulkOrderQuote(selection, service, fulfilment);
  return quote ? `${contact.whatsapp}?text=${encodeURIComponent(quote)}` : undefined;
}
