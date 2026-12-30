import { describe, expect, it } from "vitest";
import { orderEstimate, orderWhatsApp, type PrintOrder } from "@/lib/print-order";
import { bannerTerms } from "@/lib/service-prices";
const base: PrintOrder = { slug: "document-printing", name: "Document Printing", quantity: 10, unit: "pages", selections: { "Print colour": "Black & white" }, laminate: false, speed: "Standard", delivery: "Collection in Nairobi", artwork: "Send it on WhatsApp", notes: "", width: "", height: "" };
describe("Printing order estimates", () => {
  it("calculates document colour rates", () => { expect(orderEstimate(base).total).toBe(100); expect(orderEstimate({...base,selections:{"Print colour":"Colour"}}).total).toBe(200); });
  it("charges lamination per sheet", () => { expect(orderEstimate({...base,laminate:true}).total).toBe(800); expect(orderEstimate({...base,slug:"a3-printing",laminate:true}).total).toBe(1200); });
  it("applies the fixed KES 300 Rush surcharge", () => { expect(orderEstimate({...base,speed:"Rush"}).rush).toBe(300); expect(orderEstimate({...base,quantity:200,speed:"Rush"}).rush).toBe(300); });
  it("does not add an unconfigured Express surcharge", () => { expect(orderEstimate({...base,speed:"Express"}).rush).toBe(0); expect(orderEstimate({...base,quantity:200,speed:"Express"}).rush).toBe(0); });
  it("uses the configured Rush fee rather than a percentage", () => { expect(orderEstimate({...base,slug:"letterheads",quantity:25,speed:"Rush"}).rush).toBe(300); });
  it("quotes posters rather than inventing prices", () => { expect(orderEstimate({...base,slug:"flyer-printing",selections:{Type:"Posters"}}).total).toBeNull(); });
  it("quotes outsourced photo mounting and framing instead of charging stale fixed fees", () => {
    const photo: PrintOrder = { ...base, slug: "photo-printing", name: "Photo Printing", quantity: 2, unit: "photos", selections: { "Photo size": "A4", "Photo mounting": "No mounting" } };
    expect(orderEstimate(photo).total).toBe(200);
    for (const mounting of ["A5 mount", "A4 mount", "A3 mount", "A4 frame", "A3 frame", "Custom mount (quote)", "Photo framing (custom quote)"]) {
      expect(orderEstimate({ ...photo, selections: { ...photo.selections, "Photo mounting": mounting } }).total).toBeNull();
    }
  });
  it("uses selected lamination size", () => { expect(orderEstimate({...base,slug:"lamination",quantity:2,selections:{Size:"A3"}}).total).toBe(200); });
  it("sends concrete options and total to Muchera", () => { const url=new URL(orderWhatsApp(base)); expect(url.pathname).toBe("/254769938095"); expect(url.searchParams.get("text")).toContain("Estimated total: KES 100"); expect(url.searchParams.get("text")).toContain("Print colour: Black & white"); });
});
describe("Banner printing terms", () => {
  const banner: PrintOrder = { ...base, slug: "roll-up-banner-printing", name: "Roll-Up Banner Printing", quantity: 1, unit: "banners", speed: "Same day", selections: {} };
  it("retains KES 8,000 per complete banner", () => { expect(orderEstimate(banner).total).toBe(8000); expect(orderEstimate({ ...banner, quantity: 2 }).total).toBe(16000); });
  it("includes the stand", () => { expect(bannerTerms.includesStand).toBe(true); });
  it("includes the printed material", () => { expect(bannerTerms.includesPrintedMaterial).toBe(true); });
  it("includes the carry bag", () => { expect(bannerTerms.includesCarryBag).toBe(true); });
  it("adds KES 1,500 once for a requested design", () => { const estimate = orderEstimate({ ...banner, quantity: 2, artwork: "I need design assistance" }); expect(estimate.design).toBe(1500); expect(estimate.total).toBe(17500); });
  it("offers same-day printing", () => { expect(bannerTerms.sameDayPrinting).toBe(true); expect(new URL(orderWhatsApp(banner)).searchParams.get("text")).toContain("Turnaround: Same day"); });
  it("applies the configured fixed Rush fee", () => { const estimate = orderEstimate({ ...banner, speed: "Rush" }); expect(estimate.rush).toBe(300); expect(estimate.subtotal).toBe(8000); expect(estimate.total).toBe(8300); });
});