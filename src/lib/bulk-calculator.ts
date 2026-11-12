import { bulkCalculatorRates as rates } from "./service-prices";
import { contact } from "./site";

export type BulkJob = { documents: { pages: number; copies: number }[]; colour: "bw" | "colour"; paper: keyof typeof rates.papers; binding: keyof typeof rates.bindings };
export function bulkPageCount(job: BulkJob) {
  if (!job.documents.length || job.documents.some(d => !Number.isSafeInteger(d.pages) || !Number.isSafeInteger(d.copies) || d.pages < 1 || d.copies < 1)) return null;
  const pages = job.documents.reduce((sum, d) => sum + d.pages * d.copies, 0);
  return Number.isSafeInteger(pages) ? pages : null;
}
export function bulkEstimate(job: BulkJob, sides: 1 | 2) {
  const pages = bulkPageCount(job);
  if (pages === null || pages < rates.minimumPages) return null;
  const index = sides - 1;
  let raw = job.colour === "colour" ? pages * (sides === 1 ? rates.colour.single : rates.colour.double)
    : pages * (sides === 1 ? rates.blackWhite.single : rates.blackWhite.double);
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