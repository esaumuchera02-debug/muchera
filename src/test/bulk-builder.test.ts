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
    expect(quote).toContain("Total printed sides: 320");
    expect(quote).toContain("Full colour");
    expect(quote).toContain("Double-sided");
    expect(quote).toContain("Keep each document in a separate set.");
    expect(quote).toContain("Please confirm the production price");
  });

  it("applies Rush and Express surcharges to printing plus binding", () => {
    const job: BulkJob = { documents: [{ pages: 200, copies: 1 }], colour: "bw", paper: "white80", binding: "spiral", size: "A4" };
    const rush = bulkOrderEstimate({ job, sides: 1 }, { ...fulfilment, speed: "Rush" });
    const express = bulkOrderEstimate({ job, sides: 1 }, { ...fulfilment, speed: "Express" });
    expect(rush?.printing).toBe(800);
    expect(rush?.binding).toBe(150);
    expect(rush?.rush).toBe(300);
    expect(rush?.total).toBe(1250);
    expect(express?.rush).toBe(150);
    expect(express?.total).toBe(1100);
  });

  it("does not offer Rush delivery outside Nairobi", () => {
    const job: BulkJob = { documents: [{ pages: 200, copies: 1 }], colour: "bw", paper: "white80", binding: "none", size: "A4" };
    expect(bulkOrderEstimate({ job, sides: 1 }, { ...fulfilment, speed: "Rush", delivery: "Outside Nairobi" })).toBeNull();
    expect(bulkOrderQuote({ job, sides: 1 }, "Bulk Printing", { ...fulfilment, speed: "Rush", delivery: "Outside Nairobi" })).toBeNull();
  });

  it("routes A3 through manual quotation instead of an estimated total", () => {
    expect(bulkQuote(a3Job, 1, "Bulk Printing")).toContain("Final price: Please quote");
    expect(bulkOrderEstimate({ job: a3Job, sides: 1 }, fulfilment)).toBeNull();
    const quote = bulkOrderQuote({ job: a3Job, sides: 1 }, "Bulk Printing", fulfilment);
    expect(quote).toContain("Turnaround: Standard");
    expect(quote).toContain("Delivery: Collection in Nairobi");
    expect(quote).toContain("Final price: Please quote");
    expect(quote?.match(/Final price: Please quote/g)).toHaveLength(1);
    expect(quote).not.toContain("Estimated total: KES");
  });
});
