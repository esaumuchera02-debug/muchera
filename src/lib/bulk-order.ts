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
  const quote = bulkQuote(selection.job, selection.sides, service);
  const result = bulkOrderEstimate(selection, fulfilment);
  if (!quote || !result) return null;
  return `${quote.split("\n").filter(line => !line.startsWith("Estimated total:") && !line.startsWith("Please confirm")).join("\n")}\nTurnaround: ${fulfilment.speed}\nTurnaround fee: KES ${result.rush}\nDelivery: ${fulfilment.delivery}\nArtwork: ${fulfilment.artwork}\nEstimated total: KES ${result.total}\nPlease confirm final pricing and any delivery or design fees before printing.`;
}
export function bulkOrderWhatsApp(selection: BulkSelection, service: string, fulfilment: BulkFulfilment) {
  const quote = bulkOrderQuote(selection, service, fulfilment);
  return quote ? `${contact.whatsapp}?text=${encodeURIComponent(quote)}` : undefined;
}