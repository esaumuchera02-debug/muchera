import { describe, it, expect } from "vitest";
import { servicePrices, priceFor, turnaround } from "@/lib/service-prices";
describe("Approved reference rates", () => {
  const rules = [
    ["roll-up-banner-printing", [8000], undefined],
    ["photocopying", [5, 10], undefined], ["document-printing", [10, 20], 70],
    ["a3-printing", [20, 30], 100], ["photo-printing", [100], undefined],
    ["lamination", [50, 70, 100], undefined], ["business-card-printing", [10], undefined],
    ["envelopes", [25], undefined], ["certificates", [100], 70],
    ["letterheads", [45], undefined], ["flyer-printing", [20], undefined], ["brochures", [70], undefined],
  ] as const;
  for (const [slug, amounts, addOn] of rules) it(`${slug} uses the adopted KES rates`, () => {
    expect(servicePrices[slug]?.options.map(p => p.amount)).toEqual(amounts);
    expect(servicePrices[slug]?.addOn).toBe(addOn);
  });
  it("leaves unlisted and design prices as quotations", () => {
    expect(priceFor("design", "business-card-printing")).toBeUndefined();
    expect(priceFor("printing", "phone-accessories")).toBeUndefined();
  });
  it("shows Bulk Printing and Bulk Photocopying from KES 3 per page", () => {
    for (const slug of ["bulk-printing", "bulk-photocopying", "bulk-photocopy-and-printing"]) {
      expect(priceFor("printing", slug)?.options[0]?.amount).toBe(3);
      expect(priceFor("printing", slug)?.options.map(option => option.amount)).toEqual([3, 2.5, 7, 6]);
    }
  });
  it("uses the reference turnaround terms without inventing rush amounts", () => {
    expect(turnaround).toEqual([{ name: "Rush", duration: "24 hrs", extra: true }, { name: "Express", duration: "2 days", extra: true }, { name: "Standard", duration: "3 days", extra: false }]);
  });
});