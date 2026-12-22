import { describe, expect, it } from "vitest";
import { bulkOrderEstimate, bulkOrderQuote } from "@/lib/bulk-order";
import { orderEstimate, type PrintOrder } from "@/lib/print-order";
import type { BulkJob } from "@/lib/bulk-calculator";

const job: BulkJob = {
  documents: [{ id: "doc-1", pages: 200, copies: 1 }],
  colour: "bw",
  paper: "white80",
  binding: "none",
  size: "A4",
};
const selection = { job, sides: 1 as const };
const fulfilment = { speed: "Standard", delivery: "Collection in Nairobi", artwork: "Customer supplied" };
const base: PrintOrder = {
  slug: "bulk-printing",
  name: "Bulk Printing",
  quantity: 200,
  unit: "printed sides",
  selections: {},
  laminate: false,
  speed: "Standard",
  delivery: "Collection in Nairobi",
  artwork: "Customer supplied",
  notes: "",
  width: "",
  height: "",
  bulkDetails: selection,
};

describe("Ngara bulk-print turnaround", () => {
  it("keeps Standard at the base estimate", () => {
    expect(bulkOrderEstimate(selection, fulfilment)?.total).toBe(800);
    expect(bulkOrderEstimate(selection, fulfilment)?.rush).toBe(0);
  });

  it("adds KES 500 for Express", () => {
    const estimate = bulkOrderEstimate(selection, { ...fulfilment, speed: "Express" });
    expect(estimate?.rush).toBe(500);
    expect(estimate?.total).toBe(1300);
    expect(orderEstimate({ ...base, speed: "Express" }).total).toBe(1300);
  });

  it("adds KES 1,500 for Nairobi Rush within 24 hours", () => {
    const estimate = bulkOrderEstimate(selection, { ...fulfilment, speed: "Rush" });
    expect(estimate?.rush).toBe(1500);
    expect(estimate?.total).toBe(2300);
    expect(orderEstimate({ ...base, speed: "Rush" }).total).toBe(2300);
  });

  it("does not offer Rush outside Nairobi", () => {
    expect(bulkOrderEstimate(selection, { ...fulfilment, speed: "Rush", delivery: "Outside Nairobi" })).toBeNull();
  });

  it("includes the selected turnaround commitment in WhatsApp quotes", () => {
    const url = new URL(bulkOrderQuote(selection, "Bulk Printing", { ...fulfilment, speed: "Express" })!.replace("https://wa.me", "https://wa.me"));
    expect(url.searchParams.get("text")).toContain("Turnaround: Express · 2 days");
    expect(url.searchParams.get("text")).toContain("Turnaround fee: KES 500");
  });
});
