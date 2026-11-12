export type PriceOption = { label: string; amount: number; unit: string };
export type ServicePrice = { options: PriceOption[]; addOn?: number; note?: string };
export const bulkCalculatorRates = {
  colour: { single: 7, double: 6 },
  blackWhite: { start: [5, 4.5], at500: [3, 2.5], at2500Total: [6250, 5000], tail: [2.5, 2] },
  minimum: 200,
  papers: { white80: { name: "White 80gsm", extra: [0, 0] }, cream80: { name: "Cream 80gsm", extra: [0.6, 0.6] }, white100: { name: "White 100gsm", extra: [0.5, 0.5] }, glossy150: { name: "Glossy 150gsm", extra: [15, 8] } },
  bindings: { none: { name: "No binding", fee: 0, maxSheets: null }, tape: { name: "Tape binding", fee: 50, maxSheets: 200 }, thread: { name: "Thread binding", fee: 300, maxSheets: null }, spiral: { name: "Spiral comb binding", fee: 150, maxSheets: null } },
} as const;
export const servicePrices: Record<string, ServicePrice> = {
  photocopying: { options: [{ label: "Black & white", amount: 5, unit: "copy" }, { label: "Colour", amount: 10, unit: "copy" }] },
  "document-printing": { options: [{ label: "Black & white", amount: 10, unit: "page" }, { label: "Colour", amount: 20, unit: "page" }], addOn: 70 },
  "a3-printing": { options: [{ label: "Black & white", amount: 20, unit: "page" }, { label: "Colour", amount: 30, unit: "page" }], addOn: 100 },
  "photo-printing": { options: [{ label: "", amount: 100, unit: "photo" }] },
  lamination: { options: [{ label: "ID size", amount: 50, unit: "sheet" }, { label: "A4", amount: 70, unit: "sheet" }, { label: "A3", amount: 100, unit: "sheet" }], note: "Printing charged separately" },
  "business-card-printing": { options: [{ label: "", amount: 10, unit: "card" }] },
  envelopes: { options: [{ label: "", amount: 25, unit: "envelope" }] },
  certificates: { options: [{ label: "", amount: 60, unit: "certificate" }], addOn: 70 },
  letterheads: { options: [{ label: "", amount: 45, unit: "letterhead" }] },
  "flyer-printing": { options: [{ label: "Flyers", amount: 20, unit: "piece" }] },
  brochures: { options: [{ label: "", amount: 70, unit: "brochure" }] },
};
export const turnaround = [{ name: "Rush", duration: "24 hrs", extra: true }, { name: "Express", duration: "2 days", extra: true }, { name: "Standard", duration: "3 days", extra: false }] as const;
export function priceFor(department: string, slug: string) { return department === "printing" ? servicePrices[slug] : undefined; }
export const referenceServiceOrder = ["bulk-printing", "bulk-photocopying", "photocopying", "document-printing", "a3-printing", "photo-printing", "lamination", "business-card-printing", "envelopes", "certificates", "letterheads", "flyer-printing", "brochures", "campaign-printing", "corporate-branding", "stickers-labels", "phone-accessories"];
export const referenceNames: Record<string, string> = { "business-card-printing": "Business Cards", "flyer-printing": "Posters & Flyers", lamination: "Lamination" };