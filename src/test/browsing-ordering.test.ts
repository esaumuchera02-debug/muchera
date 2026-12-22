import { describe, expect, it } from "vitest";
import { matchesService } from "@/lib/service-search";
import { serviceCatalog } from "@/lib/service-catalog";
import { cartEstimate, cartWhatsApp, readPrintCart } from "@/lib/print-cart";
import type { PrintOrder } from "@/lib/print-order";
import { bulkOrderEstimate, bulkOrderWhatsApp, type BulkSelection } from "@/lib/bulk-order";
import { paymentMethods } from "@/lib/payment-methods";

const order: PrintOrder = { slug: "photo-printing", name: "Photo Printing", quantity: 2, unit: "photos", selections: {}, laminate: false, speed: "Standard", delivery: "Collection in Nairobi", artwork: "Send it on WhatsApp", notes: "", width: "", height: "" };
const selection: BulkSelection = { job: { documents: [{ pages: 200, copies: 1 }], colour: "colour", paper: "white80", binding: "spiral" }, sides: 2 };
const fulfilment = { speed: "Standard", delivery: "Nairobi CBD", artwork: "Send it on WhatsApp" };
describe("Service browsing and shared cart", () => {
  it("finds stickers and reels without case or punctuation sensitivity", () => {
    expect(serviceCatalog.filter(s => matchesService(s, "STICKERS" )).some(s => s.slug === "stickers-labels")).toBe(true);
    expect(serviceCatalog.filter(s => matchesService(s, "reels-editing")).some(s => s.slug === "reels-editing")).toBe(true);
    expect(serviceCatalog.filter(s => matchesService(s, "zzzznothing"))).toHaveLength(0);
  });
  it("restores valid orders and rejects malformed saved items", () => { expect(readPrintCart(JSON.stringify([order, {name: "Bad", quantity: 1}, {...order, quantity: -1}]))).toEqual([order]); expect(readPrintCart("bad json")).toEqual([]); });
  it("combines distinct quantities and service specifications in WhatsApp checkout", () => {
    const text = new URL(cartWhatsApp([order, {...order, name: "Document Printing", slug: "document-printing", quantity: 10}]) ?? "https://example.com").searchParams.get("text");
    expect(text).toContain("Service: Photo Printing"); expect(text).toContain("Quantity: 2 photos"); expect(text).toContain("Service: Document Printing"); expect(text).toContain("Quantity: 10 photos"); expect(cartWhatsApp([])).toBeUndefined();
  });
  it("keeps unknown-price items separate from the known subtotal", () => { expect(cartEstimate([order, {...order, slug: "custom-printing"}])).toEqual({knownTotal: 200, needsQuote: true}); });
});
describe("Bulk calculator to order form", () => {
  it("carries the 200–499 tier double-sided KES 9 colour rate and spiral fee to checkout", () => { expect(bulkOrderEstimate(selection, fulfilment)).toMatchObject({printing: 1800, binding: 150, rush: 0, total: 1950}); const url = bulkOrderWhatsApp(selection, "Bulk Printing", fulfilment); const text = new URL(url ?? "https://example.com").searchParams.get("text"); expect(text).toContain("Document 1: 200 pages × 1 copies"); expect(text).toContain("Sides: Double-sided"); expect(text).toContain("Delivery: Nairobi CBD"); expect(text).toContain("Estimated total: KES 1950"); });
  it("applies the fixed KES 300 Rush surcharge", () => { expect(bulkOrderEstimate(selection, {...fulfilment, speed: "Rush"})).toMatchObject({rush: 300, total: 2250}); });
  it("does not add an unconfigured Express surcharge", () => { expect(bulkOrderEstimate(selection, {...fulfilment, speed: "Express"})).toMatchObject({rush: 0, total: 1950}); });
  it("blocks tape beyond 200 sheets and Rush outside Nairobi", () => { expect(bulkOrderEstimate({...selection, sides: 1, job: {...selection.job, binding: "tape", documents: [{pages: 401, copies: 1}]}}, fulfilment)).toBeNull(); expect(bulkOrderWhatsApp(selection, "Bulk Printing", {...fulfilment, speed: "Rush", delivery: "Outside Nairobi"})).toBeUndefined(); });
});
it("offers the four owner-confirmed payment methods", () => { expect(paymentMethods).toEqual(["M-Pesa", "Bank", "Card", "PayPal"]); });