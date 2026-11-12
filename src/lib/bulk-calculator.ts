import { bulkCalculatorRates as rates } from "./service-prices";
import { contact } from "./site";

export type BulkJob = { documents: { pages: number; copies: number }[]; colour: "bw" | "colour"; paper: keyof typeof rates.papers; binding: keyof typeof rates.bindings };
export function bulkEstimate(job: BulkJob, sides: 1 | 2) {
  if (!job.documents.length || job.documents.some(d => !Number.isSafeInteger(d.pages) || !Number.isSafeInteger(d.copies) || d.pages < 1 || d.copies < 1)) return null;
  const pages = job.documents.reduce((sum, d) => sum + d.pages * d.copies, 0);
  if (!Number.isSafeInteger(pages)) return null;
  const index = sides - 1;
  const bw = rates.blackWhite;
  let raw = job.colour === "colour" ? pages * (sides === 1 ? rates.colour.single : rates.colour.double)
    : pages < 500 ? pages * ((bw.at500[index] ?? 0) + ((bw.start[index] ?? 0) - (bw.at500[index] ?? 0)) * (1 - pages / 500) ** 3)
    : pages < 2500 ? 500 * (bw.at500[index] ?? 0) + (pages - 500) * ((bw.at2500Total[index] ?? 0) - 500 * (bw.at500[index] ?? 0)) / 2000
    : pages * (bw.tail[index] ?? 0);
  raw += pages * (rates.papers[job.paper].extra[index] ?? 0);
  const rounded = Math.ceil(raw - 1e-9);
  const printing = Math.max(rates.minimum, rounded);
  const copies = job.documents.reduce((sum, d) => sum + d.copies, 0);
  const binding = copies * rates.bindings[job.binding].fee;
  const max = rates.bindings[job.binding].maxSheets;
  return { pages, copies, printing, binding, total: printing + binding, perPage: printing / pages, minimumApplied: rounded < rates.minimum,
    sheets: job.documents.reduce((sum, d) => sum + Math.ceil(d.pages / sides) * d.copies, 0),
    bindingAllowed: max === null || job.documents.every(d => Math.ceil(d.pages / sides) <= max) };
}
export function bulkQuote(job: BulkJob, sides: 1 | 2, service: string) {
  const result = bulkEstimate(job, sides);
  if (!result || !result.bindingAllowed) return null;
  return ["Order — MUCHERA ORIGIN", `Service: ${service}`, ...job.documents.map((d, i) => `Document ${i + 1}: ${d.pages} pages × ${d.copies} copies`),
    `Colour: ${job.colour === "colour" ? "Colour" : "Black and white"}`, `Paper: ${rates.papers[job.paper].name}`, `Sides: ${sides === 1 ? "Single-sided" : "Double-sided"}`,
    `Total printed pages: ${result.pages}`, `Sheets: ${result.sheets}`, `Binding: ${rates.bindings[job.binding].name}`, `Printing: KES ${result.printing}`, `Binding fee: KES ${result.binding}`, `Estimated total: KES ${result.total}`, "Please confirm final pricing, turnaround and any delivery fees before printing."].join("\n");
}
export function bulkWhatsApp(job: BulkJob, sides: 1 | 2, service: string) {
  const quote = bulkQuote(job, sides, service);
  return quote ? `${contact.whatsapp}?text=${encodeURIComponent(quote)}` : undefined;
}