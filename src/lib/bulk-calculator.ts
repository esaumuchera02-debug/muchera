import { bulkCalculatorRates as rates, bulkRate } from "./service-prices";
import { contact } from "./site";

export type BulkJob = {
  documents: { id?: string; pages: number; copies: number }[];
  colour: "bw" | "colour";
  paper: keyof typeof rates.papers;
  binding: keyof typeof rates.bindings;
  /** A3 is quote-only until an approved bulk A3 rate is configured. */
  size?: "A4" | "A3";
  notes?: string;
};
export function bulkPageCount(job: BulkJob) {
  if (!job.documents.length || job.documents.some(d => !Number.isSafeInteger(d.pages) || !Number.isSafeInteger(d.copies) || d.pages < 1 || d.copies < 1)) return null;
  const pages = job.documents.reduce((sum, d) => sum + d.pages * d.copies, 0);
  return Number.isSafeInteger(pages) ? pages : null;
}
export function bulkEstimate(job: BulkJob, sides: 1 | 2) {
  // The approved bulk rates are for A4. Never apply them to A3 jobs.
  if (job.size === "A3") return null;
  const pages = bulkPageCount(job);
  if (pages === null || pages < rates.minimumPages) return null;
  const index = sides - 1;
  const tier = rates.tiers.find(item => pages >= item.min && pages <= item.max) ?? rates.tiers[0];
  const unitRate = bulkRate(pages, job.colour, sides);
  const paperExtra = rates.papers[job.paper].extra[index] ?? 0;
  const raw = pages * (unitRate + paperExtra);
  const rounded = Math.ceil(raw - 1e-9);
  const printing = Math.max(rates.minimum, rounded);
  const copies = job.documents.reduce((sum, d) => sum + d.copies, 0);
  const binding = copies * rates.bindings[job.binding].fee;
  const max = rates.bindings[job.binding].maxSheets;
  return { pages, copies, tierMin: tier.min, tierMax: tier.max, unitRate, paperExtra, printing, binding, total: printing + binding, perPage: printing / pages, minimumApplied: rounded < rates.minimum,
    sheets: job.documents.reduce((sum, d) => sum + Math.ceil(d.pages / sides) * d.copies, 0),
    bindingAllowed: max === null || job.documents.every(d => Math.ceil(d.pages / sides) <= max) };
}
function documentLines(job: BulkJob) {
  return job.documents.map((d, i) => `Document ${i + 1}: ${d.pages} pages × ${d.copies} copies`);
}
export function bulkCustomQuote(job: BulkJob, sides: 1 | 2, service: string) {
  const pages = bulkPageCount(job);
  if (pages === null || pages < rates.minimumPages) return null;
  return [
    `Bulk ${service.toLowerCase().includes("photocopy") ? "photocopy" : "print"} quotation request — MUCHERA ORIGIN`,
    `Service: ${service}`,
    `Paper size: ${job.size ?? "A4"}`,
    ...documentLines(job),
    `Total ${service.toLowerCase().includes("photocopy") ? "photocopied" : "printed"} sides: ${pages.toLocaleString("en-KE")}`,
    `${service.toLowerCase().includes("photocopy") ? "Copy colour" : "Print colour"}: ${job.colour === "colour" ? "Full colour" : "Black & white"}`,
    `Paper: ${rates.papers[job.paper].name}`,
    `Sides: ${sides === 1 ? "Single-sided" : "Double-sided"}`,
    `Finishing: ${rates.bindings[job.binding].name}`,
    job.notes?.trim() ? `Special instructions: ${job.notes.trim()}` : "",
    "Final price: Please quote",
    `Please confirm the production price, finishing fee and turnaround before ${service.toLowerCase().includes("photocopy") ? "photocopying" : "printing"}.`,
  ].filter(Boolean).join("\n");
}
export function bulkQuote(job: BulkJob, sides: 1 | 2, service: string) {
  if (job.size === "A3") return bulkCustomQuote(job, sides, service);
  const result = bulkEstimate(job, sides);
  if (!result || !result.bindingAllowed) return null;
  return ["Order — MUCHERA ORIGIN", `Service: ${service}`, `Paper size: ${job.size ?? "A4"}`, ...documentLines(job),
    `Colour: ${job.colour === "colour" ? "Colour" : "Black and white"}`, `Paper: ${rates.papers[job.paper].name}`, `Sides: ${sides === 1 ? "Single-sided" : "Double-sided"}`,
    `Total ${service.toLowerCase().includes("photocopy") ? "photocopied" : "printed"} sides: ${result.pages}`, `Rate tier: ${result.tierMin.toLocaleString("en-KE")}–${result.tierMax === Infinity ? "above" : result.tierMax.toLocaleString("en-KE")} printed sides`, `Rate per printed side: KES ${result.unitRate}`, `Paper upgrade per side: KES ${result.paperExtra}`, `Sheets: ${result.sheets}`, `Binding: ${rates.bindings[job.binding].name}`, `Printing: KES ${result.printing}`, `Binding fee: KES ${result.binding}`,
    `Estimated total: KES ${result.total}`, job.notes?.trim() ? `Special instructions: ${job.notes.trim()}` : "",
    "Please confirm final pricing, turnaround and any delivery fees before printing."].filter(Boolean).join("\n");
}
export function bulkWhatsApp(job: BulkJob, sides: 1 | 2, service: string) {
  const quote = bulkQuote(job, sides, service);
  return quote ? `${contact.whatsapp}?text=${encodeURIComponent(quote)}` : undefined;
}
