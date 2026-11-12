import { describe, expect, it } from "vitest";
import { bulkEstimate, bulkWhatsApp, type BulkJob } from "@/lib/bulk-calculator";
const job: BulkJob = { documents: [{ pages: 100, copies: 1 }], colour: "colour", paper: "white80", binding: "none" };
describe("Approved bulk calculator rules", () => {
  it("charges KES 7 per single-sided colour page", () => { expect(bulkEstimate(job, 1)?.total).toBe(700); });
  it("charges KES 6 per double-sided colour page, not sheet", () => { expect(bulkEstimate(job, 2)?.total).toBe(600); expect(bulkEstimate(job, 2)?.sheets).toBe(50); });
  it("combines pages across documents and copies", () => { expect(bulkEstimate({...job, documents: [{ pages: 100, copies: 3 }, { pages: 50, copies: 2 }]}, 1)?.total).toBe(2800); });
  it("uses reference black-and-white volume pricing", () => { for (const [pages, single, double] of [[100, 403, 353], [500, 1500, 1250], [1500, 3875, 3125], [2500, 6250, 5000], [3000, 7500, 6000]] as const) { const j = {...job, colour: "bw" as const, documents: [{pages, copies: 1}]}; expect(bulkEstimate(j, 1)?.printing).toBe(single); expect(bulkEstimate(j, 2)?.printing).toBe(double); } });
  it("applies KES 200 minimum before binding", () => { expect(bulkEstimate({...job, documents: [{pages: 1, copies: 1}], binding: "tape"}, 1)?.total).toBe(250); });
  it("charges cream paper KES 0.60 per page", () => { expect(bulkEstimate({...job, paper: "cream80"}, 1)?.total).toBe(760); });
  it("charges white 100gsm KES 0.50 per page", () => { expect(bulkEstimate({...job, paper: "white100"}, 2)?.total).toBe(650); });
  it("charges glossy paper KES 15 single and 8 double per page", () => { expect(bulkEstimate({...job, paper: "glossy150"}, 1)?.total).toBe(2200); expect(bulkEstimate({...job, paper: "glossy150"}, 2)?.total).toBe(1400); });
  for (const [binding, fee] of [["tape",50],["thread",300],["spiral",150]] as const) it(`charges ${binding} per copy`, () => { expect(bulkEstimate({...job, documents: [{pages: 100, copies: 3}], binding}, 1)?.binding).toBe(3 * fee); });
  it("limits tape to 200 sheets per document", () => { const j = {...job, binding: "tape" as const, documents: [{pages: 400, copies: 1}]}; expect(bulkEstimate(j, 1)?.bindingAllowed).toBe(false); expect(bulkEstimate(j, 2)?.bindingAllowed).toBe(true); expect(bulkEstimate({...j, documents: [{pages: 401, copies: 1}]}, 2)?.bindingAllowed).toBe(false); });
  it("counts odd pages separately for each copy", () => { expect(bulkEstimate({...job, documents: [{pages: 3, copies: 2}]}, 2)?.sheets).toBe(4); });
  it("rejects invalid page inputs", () => { expect(bulkEstimate({...job, documents: [{pages: 0, copies: 1}]}, 1)).toBeNull(); expect(bulkEstimate({...job, documents: [{pages: 1.5, copies: 1}]}, 1)).toBeNull(); });
  it("sends the selected calculation to Muchera", () => { const url = new URL(bulkWhatsApp(job, 2, "Bulk Printing") ?? ""); expect(url.pathname).toBe("/254769938095"); expect(url.searchParams.get("text")).toContain("Estimated total: KES 600"); expect(url.searchParams.get("text")).toContain("Double-sided"); });
});