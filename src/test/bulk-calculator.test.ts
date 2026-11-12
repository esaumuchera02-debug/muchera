import { describe, expect, it } from "vitest";
import { bulkEstimate, bulkWhatsApp, type BulkJob } from "@/lib/bulk-calculator";
const job: BulkJob = { documents: [{ pages: 200, copies: 1 }], colour: "colour", paper: "white80", binding: "none" };
describe("Approved bulk calculator rules", () => {
  it("charges KES 7 per single-sided colour page", () => { expect(bulkEstimate(job, 1)?.total).toBe(1400); });
  it("charges KES 6 per double-sided colour page, not sheet", () => { expect(bulkEstimate(job, 2)?.total).toBe(1200); expect(bulkEstimate(job, 2)?.sheets).toBe(100); });
  it("combines pages across documents and copies", () => { expect(bulkEstimate({...job, documents: [{ pages: 100, copies: 3 }, { pages: 50, copies: 2 }]}, 1)?.total).toBe(2800); });
  it("uses the confirmed flat black-and-white page rates", () => { const j = {...job, colour: "bw" as const}; expect(bulkEstimate(j, 1)?.printing).toBe(600); expect(bulkEstimate(j, 2)?.printing).toBe(500); });
  it("requires at least 200 total printed pages across documents and copies", () => { expect(bulkEstimate({...job, documents: [{pages: 199, copies: 1}]}, 1)).toBeNull(); expect(bulkEstimate({...job, documents: [{pages: 100, copies: 2}]}, 1)?.pages).toBe(200); });
  it("charges cream paper KES 0.60 per page", () => { expect(bulkEstimate({...job, paper: "cream80"}, 1)?.total).toBe(1520); });
  it("charges white 100gsm KES 0.50 per page", () => { expect(bulkEstimate({...job, paper: "white100"}, 2)?.total).toBe(1300); });
  it("charges glossy paper KES 15 single and 8 double per page", () => { expect(bulkEstimate({...job, paper: "glossy150"}, 1)?.total).toBe(4400); expect(bulkEstimate({...job, paper: "glossy150"}, 2)?.total).toBe(2800); });
  for (const [binding, fee] of [["tape",50],["thread",300],["spiral",150]] as const) it(`charges ${binding} per copy`, () => { expect(bulkEstimate({...job, documents: [{pages: 200, copies: 3}], binding}, 1)?.binding).toBe(3 * fee); });
  it("limits tape to 200 sheets per document", () => { const j = {...job, binding: "tape" as const, documents: [{pages: 400, copies: 1}]}; expect(bulkEstimate(j, 1)?.bindingAllowed).toBe(false); expect(bulkEstimate(j, 2)?.bindingAllowed).toBe(true); expect(bulkEstimate({...j, documents: [{pages: 401, copies: 1}]}, 2)?.bindingAllowed).toBe(false); });
  it("counts odd pages separately for each copy", () => { expect(bulkEstimate({...job, documents: [{pages: 101, copies: 2}]}, 2)?.sheets).toBe(102); });
  it("rejects invalid page inputs", () => { expect(bulkEstimate({...job, documents: [{pages: 0, copies: 1}]}, 1)).toBeNull(); expect(bulkEstimate({...job, documents: [{pages: 1.5, copies: 1}]}, 1)).toBeNull(); });
  it("sends the selected calculation to Muchera", () => { const url = new URL(bulkWhatsApp(job, 2, "Bulk Printing") ?? ""); expect(url.pathname).toBe("/254769938095"); expect(url.searchParams.get("text")).toContain("Estimated total: KES 1,200"); expect(url.searchParams.get("text")).toContain("Double-sided"); });
});