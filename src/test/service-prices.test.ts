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
  it("shows Bulk Printing and Bulk Photocopying from KES 2 per printed side at the highest tier", () => {
    for (const slug of ["bulk-printing", "bulk-photocopying", "bulk-photocopy-and-printing"]) {
      expect(priceFor("printing", slug)?.options[0]?.amount).toBe(2.5);
      expect(Math.min(...(priceFor("printing", slug)?.options.map(option => option.amount) ?? []))).toBe(2);
      expect(priceFor("printing", slug)?.options.map(option => option.amount)).toEqual([2.5, 2, 6, 5.5]);
      expect(priceFor("printing", slug)?.note).toContain("Tiered bulk rates start at 200");
    }
  });
  it("publishes market-aligned starting prices for Design Studio services", () => {
    const rates: Record<string, number> = {
      "logo-design": 3500, "brand-identity": 12000, "flyers-and-posters": 1500,
      "business-cards": 1000, "wedding-invitations": 2000, menus: 2500,
      "company-profiles": 5000, "social-media-graphics": 800,
      "website-design-development": 25000, "roll-up-banners": 2000,
    };
    for (const [slug, amount] of Object.entries(rates)) expect(priceFor("design", slug)?.options[0]?.amount).toBe(amount);
  });
  it("publishes market-aligned starting prices for Motion Studio services", () => {
    const rates: Record<string, number> = {
      "reels-editing": 2500, "tiktok-video-editing": 2500, "youtube-editing": 6000,
      "promotional-videos": 8000, "b-roll-editing": 5000,
      "video-advertisements": 6000, "short-form-content-editing": 2500,
    };
    for (const [slug, amount] of Object.entries(rates)) expect(priceFor("motion", slug)?.options[0]?.amount).toBe(amount);
  });
  it("uses the reference turnaround terms without inventing rush amounts", () => {
    expect(turnaround).toEqual([
      { name: "Rush", duration: "Same-day · within 4 hours", extra: true, fee: 300, availability: "Nairobi only" },
      { name: "Standard", duration: "Same-day or next-day · usually within 24 hours", extra: false, fee: 0 },
    ]);
  });
});