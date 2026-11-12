import { describe, expect, it } from "vitest";
import { orderEstimate, orderWhatsApp, type PrintOrder } from "@/lib/print-order";
const base: PrintOrder = { slug: "document-printing", name: "Document Printing", quantity: 10, unit: "pages", selections: { "Print colour": "Black & white" }, laminate: false, speed: "Standard", delivery: "Collection in Nairobi", artwork: "Send it on WhatsApp", notes: "", width: "", height: "" };
describe("Printing order estimates", () => {
  it("calculates document colour rates", () => { expect(orderEstimate(base).total).toBe(100); expect(orderEstimate({...base,selections:{"Print colour":"Colour"}}).total).toBe(200); });
  it("charges lamination per sheet", () => { expect(orderEstimate({...base,laminate:true}).total).toBe(800); expect(orderEstimate({...base,slug:"a3-printing",laminate:true}).total).toBe(1200); });
  it("applies rush 30 percent and minimum KES 300", () => { expect(orderEstimate({...base,speed:"Rush"}).rush).toBe(300); expect(orderEstimate({...base,quantity:200,speed:"Rush"}).rush).toBe(600); });
  it("applies express 15 percent and minimum KES 150", () => { expect(orderEstimate({...base,speed:"Express"}).rush).toBe(150); expect(orderEstimate({...base,quantity:200,speed:"Express"}).rush).toBe(300); });
  it("rounds reference supplements to whole KES", () => { expect(orderEstimate({...base,slug:"letterheads",quantity:25,speed:"Rush"}).rush).toBe(338); });
  it("quotes posters and bulk work rather than inventing prices", () => { expect(orderEstimate({...base,slug:"flyer-printing",selections:{Type:"Posters"}}).total).toBeNull(); expect(orderEstimate({...base,slug:"bulk-printing"}).total).toBeNull(); });
  it("uses selected lamination size", () => { expect(orderEstimate({...base,slug:"lamination",quantity:2,selections:{Size:"A3"}}).total).toBe(200); });
  it("sends concrete options and total to Muchera", () => { const url=new URL(orderWhatsApp(base)); expect(url.pathname).toBe("/254769938095"); expect(url.searchParams.get("text")).toContain("Estimated total: KES 100"); expect(url.searchParams.get("text")).toContain("Print colour: Black & white"); });
});