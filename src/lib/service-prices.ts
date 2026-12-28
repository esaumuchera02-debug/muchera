export type PriceOption = { label: string; amount: number; unit: string };
export type ServicePrice = { options: PriceOption[]; addOn?: number; note?: string };
export const bulkCalculatorRates = {
  // Tiered rates ported from the owner-approved Ngara Tech Hub bulk-printing model.
  // Quantity means total printed sides across all documents and copies.
  tiers: [
    { min: 200, max: 499, blackWhite: { single: 4, double: 3.5 }, colour: { single: 10, double: 9 } },
    { min: 500, max: 999, blackWhite: { single: 3.5, double: 3 }, colour: { single: 8, double: 7 } },
    { min: 1000, max: 2499, blackWhite: { single: 3, double: 2.5 }, colour: { single: 6, double: 5.5 } },
    { min: 2500, max: Infinity, blackWhite: { single: 2.5, double: 2 }, colour: { single: 6, double: 5.5 } },
  ],
  // Starting rates are used in catalogue cards; the calculator resolves the exact tier.
  colour: { single: 6, double: 5.5 },
  blackWhite: { single: 2.5, double: 2 },
  minimumPages: 200,
  minimum: 200,
  papers: { white80: { name: "White 80gsm", extra: [0, 0] }, cream80: { name: "Cream 80gsm", extra: [0.6, 0.6] }, white100: { name: "White 100gsm", extra: [0.5, 0.5] }, glossy150: { name: "Glossy 150gsm", extra: [15, 8] } },
  bindings: { none: { name: "No binding", fee: 0, maxSheets: null }, tape: { name: "Tape binding", fee: 50, maxSheets: 200 }, thread: { name: "Thread binding", fee: 300, maxSheets: null }, spiral: { name: "Spiral comb binding", fee: 150, maxSheets: null } },
} as const;
export function bulkRate(quantity: number, colour: "bw" | "colour", sides: 1 | 2): number {
  const tier = bulkCalculatorRates.tiers.find(item => quantity >= item.min && quantity <= item.max) ?? bulkCalculatorRates.tiers[0];
  const selected = colour === "colour" ? tier.colour : tier.blackWhite;
  return sides === 1 ? selected.single : selected.double;
}
export const servicePrices: Record<string, ServicePrice> = {

  // Design Studio — market-aligned starting prices (KES; printing excluded).
  "logo-design": { options: [{ label: "Logo design", amount: 3500, unit: "project" }], note: "Starting price for a focused logo brief. Multiple concepts, complex illustration and full brand systems are quoted separately." },
  "brand-identity": { options: [{ label: "Starter brand identity", amount: 12000, unit: "package" }], note: "Starting scope: logo direction, colour palette, typography and a concise brand guide. Applications and extended guidelines are quoted separately." },
  "flyers-and-posters": { options: [{ label: "Flyer or poster design", amount: 1500, unit: "design" }], note: "One design direction with print-ready artwork. Printing, extensive retouching and multiple versions are separate." },
  "business-cards": { options: [{ label: "Business card design", amount: 1000, unit: "design" }], note: "Design only; printing and additional variants are charged separately." },
  "wedding-invitations": { options: [{ label: "Wedding invitation design", amount: 2000, unit: "design" }], note: "Digital or print-ready invitation artwork. RSVP suites, maps and matching stationery are quoted separately." },
  "menus": { options: [{ label: "Menu design", amount: 2500, unit: "menu" }], note: "Starting price for a simple menu layout. Multi-page menus and extensive item retouching are quoted separately." },
  "company-profiles": { options: [{ label: "Company profile design", amount: 5000, unit: "project" }], note: "Starting price for a concise profile. Copywriting, content development and longer multi-page profiles are quoted by page count and scope." },
  "social-media-graphics": { options: [{ label: "Social media graphic", amount: 800, unit: "graphic" }], note: "Single static branded graphic. Monthly batches and campaign sets receive package pricing." },
  "website-design-development": { options: [{ label: "Business website", amount: 25000, unit: "project" }], note: "Starting price for a small responsive website. Final quote depends on page count, content, integrations and functionality." },
  "roll-up-banners": { options: [{ label: "Roll-up banner artwork", amount: 2000, unit: "design" }], note: "Artwork design only; banner printing and stand are separate." },
  // Motion Studio — client-supplied footage, unless a production brief says otherwise.
  "reels-editing": { options: [{ label: "Instagram Reel edit", amount: 2500, unit: "video" }], note: "Starting price for a short edit from supplied footage with clean cuts, basic captions and music. Complex motion graphics are extra." },
  "tiktok-video-editing": { options: [{ label: "TikTok video edit", amount: 2500, unit: "video" }], note: "Starting price for a short vertical edit from supplied footage. Advanced effects, heavy animation and multiple versions are quoted separately." },
  "youtube-editing": { options: [{ label: "YouTube edit up to 10 minutes", amount: 6000, unit: "video" }], note: "Starting price for a straightforward edit from organised footage. Longer videos, multi-camera edits and extensive graphics cost more." },
  "promotional-videos": { options: [{ label: "Promotional video edit", amount: 8000, unit: "video" }], note: "Starting price using client-supplied footage. Filming, scripting, voice-over and advanced animation are additional." },
  "b-roll-editing": { options: [{ label: "B-roll edit", amount: 5000, unit: "video" }], note: "Starting price for selecting and assembling supplied supporting footage into a polished sequence." },
  "video-advertisements": { options: [{ label: "Video advertisement edit", amount: 6000, unit: "video" }], note: "Starting price for a short ad using supplied footage and a clear brief. Multiple cut-downs and advanced motion graphics are quoted separately." },
  "short-form-content-editing": { options: [{ label: "Short-form video edit", amount: 2500, unit: "video" }], note: "Starting price for one short vertical video. Batch and monthly packages are available." },

  "print-bundles-and-packages": { options: [{ label: "Ready-made print bundle", amount: 11800, unit: "bundle" }], note: "From KSh 11,800. Package-specific inclusions and final quotation are confirmed before payment." },
  "roll-up-banner-printing": { options: [{ label: "Roll-Up Banner Printing", amount: 8000, unit: "banner" }], note: "Includes stand, printed material and carry bag" },
  "bulk-printing": { options: [{ label: "Black & white · Single-sided", amount: 4, unit: "page" }, { label: "Black & white · Double-sided", amount: 3.5, unit: "page" }, { label: "Colour · Single-sided", amount: 10, unit: "page" }, { label: "Colour · Double-sided", amount: 9, unit: "page" }], note: "Starting rates for 200–499 printed sides. Your exact rate decreases by volume tier; paper upgrades and binding are additional." },
  "bulk-photocopying": { options: [{ label: "Black & white · Single-sided", amount: 4, unit: "page" }, { label: "Black & white · Double-sided", amount: 3.5, unit: "page" }, { label: "Colour · Single-sided", amount: 10, unit: "page" }, { label: "Colour · Double-sided", amount: 9, unit: "page" }], note: "Starting rates for 200–499 printed sides. Your exact rate decreases by volume tier; paper upgrades and binding are additional." },
  "bulk-photocopy-and-printing": { options: [{ label: "Black & white · Single-sided", amount: 4, unit: "page" }, { label: "Black & white · Double-sided", amount: 3.5, unit: "page" }, { label: "Colour · Single-sided", amount: 10, unit: "page" }, { label: "Colour · Double-sided", amount: 9, unit: "page" }], note: "Starting rates for 200–499 printed sides. Your exact rate decreases by volume tier; paper upgrades and binding are additional." },
  photocopying: { options: [{ label: "Black & white", amount: 10, unit: "copy" }, { label: "Colour", amount: 20, unit: "copy" }] },
  "document-printing": { options: [{ label: "Black & white", amount: 10, unit: "page" }, { label: "Colour", amount: 20, unit: "page" }], addOn: 70 },
  "a3-printing": { options: [{ label: "Black & white", amount: 20, unit: "page" }, { label: "Colour", amount: 30, unit: "page" }], addOn: 100 },
  "photo-printing": { options: [{ label: "4 × 6 inch", amount: 50, unit: "photo" }, { label: "A5", amount: 50, unit: "photo" }, { label: "A4", amount: 100, unit: "photo" }, { label: "A3", amount: 200, unit: "photo" }], note: "Glossy photo paper. Polaroid-style retro sets: KES 400 per 10 prints. Outsourced mounting: A5 KES 400, A4 KES 600 and A3 KES 1,000. Standard outsourced framing: A4 KES 750 and A3 KES 1,500. Custom sizes and finishes are quoted after confirming supplier charges, handling and delivery." },
  lamination: { options: [{ label: "ID size", amount: 50, unit: "sheet" }, { label: "A4", amount: 70, unit: "sheet" }, { label: "A3", amount: 100, unit: "sheet" }], note: "Printing charged separately" },
  "business-card-printing": { options: [{ label: "", amount: 10, unit: "card" }] },
  envelopes: { options: [{ label: "", amount: 25, unit: "envelope" }] },
  certificates: { options: [{ label: "", amount: 100, unit: "certificate" }], addOn: 70 },
  letterheads: { options: [{ label: "", amount: 45, unit: "letterhead" }] },
  "flyer-printing": { options: [{ label: "Flyers", amount: 20, unit: "piece" }] },
  brochures: { options: [{ label: "", amount: 70, unit: "brochure" }] },
};
export const turnaround = [{ name: "Rush", duration: "Same-day · within 4 hours", extra: true, fee: 300, availability: "Nairobi only" }, { name: "Standard", duration: "Same-day or next-day · usually within 24 hours", extra: false, fee: 0 }] as const;
export const bannerTerms = { designFee: 1500, includesStand: true, includesPrintedMaterial: true, includesCarryBag: true, sameDayPrinting: true, rushFee: null } as const;
const designServiceSlugs = new Set([
  "logo-design", "brand-identity", "flyers-and-posters", "business-cards",
  "wedding-invitations", "menus", "company-profiles", "social-media-graphics",
  "website-design-development", "roll-up-banners",
]);
const motionServiceSlugs = new Set([
  "reels-editing", "tiktok-video-editing", "youtube-editing", "promotional-videos",
  "b-roll-editing", "video-advertisements", "short-form-content-editing",
]);

export function priceFor(department: string, slug: string) {
  const belongsToDepartment =
    department === "design" ? designServiceSlugs.has(slug) :
    department === "motion" ? motionServiceSlugs.has(slug) :
    department === "printing" ? !designServiceSlugs.has(slug) && !motionServiceSlugs.has(slug) :
    false;

  return belongsToDepartment ? servicePrices[slug] : undefined;
}
export const referenceServiceOrder = ["book-printing-and-binding","training-manuals","church-hymn-books-printing","coffee-table-books","bulk-printing", "bulk-photocopying", "photocopying", "document-printing", "a3-printing", "photo-printing", "lamination", "business-card-printing", "envelopes", "certificates", "letterheads", "flyer-printing", "brochures", "campaign-printing", "corporate-branding", "stickers-labels", "phone-accessories"];
export const referenceNames: Record<string, string> = { "book-printing-and-binding": "Book Printing & Binding", "training-manuals": "Training Manuals", "church-hymn-books-printing": "Church Hymn Books", "coffee-table-books": "Coffee-Table Books", "business-card-printing": "Business Cards", "flyer-printing": "Posters & Flyers", lamination: "Lamination" };