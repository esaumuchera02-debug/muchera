import { describe, expect, it } from "vitest";
import { bulkEstimate, bulkWhatsApp, type BulkJob } from "@/lib/bulk-calculator";
import { bulkRate } from "@/lib/service-prices";
const job: BulkJob = { documents: [{ pages: 200, copies: 1 }], colour: "colour", paper: "white80", binding: "none" };
describe("Tiered bulk calculator pricing", () => {
  it("uses the 200–499 tier for B&W and colour", () => {
    expect(bulkRate(200, "bw", 1)).toBe(4);
    expect(bulkRate(200, "bw", 2)).toBe(3.5);
    expect(bulkRate(200, "colour", 1)).toBe(10);
    expect(bulkRate(200, "colour", 2)).toBe(9);
    expect(bulkEstimate(job, 1)?.total).toBe(2000);
    expect(bulkEstimate(job, 2)?.total).toBe(1800);
  });
  it("switches to the 500–999 tier at 500 combined printed sides", () => {
    expect(bulkRate(499, "bw", 1)).toBe(4);
    expect(bulkRate(500, "bw", 1)).toBe(3.5);
    expect(bulkRate(500, "colour", 1)).toBe(8);
    expect(bulkRate(500, "colour", 2)).toBe(7);
  });
  it("switches to the 1,000–2,499 tier at 1,000 printed sides", () => {
    expect(bulkRate(1000, "bw", 1)).toBe(3);
    expect(bulkRate(1000, "bw", 2)).toBe(2.5);
    expect(bulkRate(1000, "colour", 1)).toBe(6);
    expect(bulkRate(1000, "colour", 2)).toBe(5.5);
  });
  it("switches to the 2,500+ tier at 2,500 printed sides", () => {
    expect(bulkRate(2499, "bw", 1)).toBe(3);
    expect(bulkRate(2500, "bw", 1)).toBe(2.5);
    expect(bulkRate(2500, "bw", 2)).toBe(2);
    expect(bulkRate(2500, "colour", 1)).toBe(6);
    expect(bulkRate(2500, "colour", 2)).toBe(5.5);
  });
  it("combines pages across documents and copies before selecting a tier", () => {
    const combined = { ...job, colour: "bw" as const, documents: [{ pages: 100, copies: 3 }, { pages: 100, copies: 2 }] };
    expect(bulkEstimate(combined, 1)?.pages).toBe(500);
    expect(bulkEstimate(combined, 1)?.unitRate).toBe(3.5);
    expect(bulkEstimate(combined, 1)?.printing).toBe(1750);
  });
  it("requires at least 200 total printed pages across documents and copies", () => {
    expect(bulkEstimate({ ...job, documents: [{ pages: 199, copies: 1 }] }, 1)).toBeNull();
    expect(bulkEstimate({ ...job, documents: [{ pages: 100, copies: 2 }] }, 1)?.pages).toBe(200);
  });
  it("charges cream paper KES 0.60 per printed side", () => {
    const result = bulkEstimate({ ...job, paper: "cream80" }, 1);
    expect(result?.paperExtra).toBe(0.6);
    expect(result?.total).toBe(2120);
  });
  it("charges white 100gsm KES 0.50 per printed side", () => {
    const result = bulkEstimate({ ...job, paper: "white100" }, 2);
    expect(result?.total).toBe(1900);
  });
  it("charges glossy paper KES 15 single-sided and KES 8 double-sided per printed side", () => {
    expect(bulkEstimate({ ...job, paper: "glossy150" }, 1)?.total).toBe(5000);
    expect(bulkEstimate({ ...job, paper: "glossy150" }, 2)?.total).toBe(3400);
  });
  for (const [binding, fee] of [["tape", 50], ["thread", 300], ["spiral", 150]] as const) {
    it(`charges ${binding} binding per document copy`, () => {
      expect(bulkEstimate({ ...job, documents: [{ pages: 200, copies: 3 }], binding }, 1)?.binding).toBe(3 * fee);
    });
  }
  it("limits tape to 200 physical sheets per document", () => {
    const j = { ...job, binding: "tape" as const, documents: [{ pages: 400, copies: 1 }] };
    expect(bulkEstimate(j, 1)?.bindingAllowed).toBe(false);
    expect(bulkEstimate(j, 2)?.bindingAllowed).toBe(true);
    expect(bulkEstimate({ ...j, documents: [{ pages: 401, copies: 1 }] }, 2)?.bindingAllowed).toBe(false);
  });
  it("counts odd pages separately for each copy", () => {
    expect(bulkEstimate({ ...job, documents: [{ pages: 101, copies: 2 }] }, 2)?.sheets).toBe(102);
  });
  it("rejects invalid page inputs", () => {
    expect(bulkEstimate({ ...job, documents: [{ pages: 0, copies: 1 }] }, 1)).toBeNull();
    expect(bulkEstimate({ ...job, documents: [{ pages: 1.5, copies: 1 }] }, 1)).toBeNull();
  });
  it("sends the selected tiered calculation to Muchera", () => {
    const url = new URL(bulkWhatsApp(job, 2, "Bulk Printing") ?? "");
    expect(url.pathname).toBe("/254769938095");
    expect(url.searchParams.get("text")).toMatch(/Estimated total: KES 1,?800/);
    expect(url.searchParams.get("text")).toContain("Rate per printed side: KES 9");
    expect(url.searchParams.get("text")).toContain("Double-sided");
  });
});