import { describe, expect, it } from "vitest";
import { bulkCustomQuote, bulkEstimate, bulkQuote, type BulkJob } from "@/lib/bulk-calculator";
import { bulkOrderEstimate, bulkOrderQuote } from "@/lib/bulk-order";

const a3Job: BulkJob = {
  documents: [{ pages: 120, copies: 2 }, { pages: 80, copies: 1 }],
  colour: "colour",
  paper: "white100",
  binding: "spiral",
  size: "A3",
  notes: "Keep each document in a separate set.",
};
const fulfilment = { speed: "Standard", delivery: "Collection in Nairobi", artwork: "Send it on WhatsApp" };

describe("A3 bulk print quotation flow", () => {
  it("does not apply A4 bulk rates to A3", () => {
    expect(bulkEstimate(a3Job, 1)).toBeNull();
    expect(bulkEstimate(a3Job, 2)).toBeNull();
  });

  it("builds a custom quote request with all job specifications", () => {
    const quote = bulkCustomQuote(a3Job, 2, "Bulk Printing");
    expect(quote).toContain("Paper size: A3");
    expect(quote).toContain("Total printed pages: 320");
    expect(quote).toContain("Full colour");
    expect(quote).toContain("Double-sided");
    expect(quote).toContain("Keep each document in a separate set.");
    expect(quote).toContain("Please confirm the production price");
  });

  it("routes A3 through manual quotation instead of an estimated total", () => {
    expect(bulkQuote(a3Job, 1, "Bulk Printing")).toContain("Final price: Please quote");
    expect(bulkOrderEstimate({ job: a3Job, sides: 1 }, fulfilment)).toBeNull();
    const quote = bulkOrderQuote({ job: a3Job, sides: 1 }, "Bulk Printing", fulfilment);
    expect(quote).toContain("Turnaround: Standard");
    expect(quote).toContain("Delivery: Collection in Nairobi");
    expect(quote).toContain("Final price: Please quote");
    expect(quote).not.toContain("Estimated total: KES");
  });
});
