import { describe, expect, it } from "vitest";
import {
  FREE_NAIROBI_DELIVERY_THRESHOLD,
  isNairobiDeliveryZone,
  qualifiesForFreeNairobiDelivery,
  MATATU_DELIVERY_FEE_KES,
} from "./print-delivery";

describe("matatu delivery pricing", () => {
  it("uses a flat KES 200 delivery fee", () => {
    expect(MATATU_DELIVERY_FEE_KES).toBe(200);
  });
});

describe("free Nairobi delivery eligibility", () => {
  it("uses a KES 10,000 print subtotal threshold", () => {
    expect(FREE_NAIROBI_DELIVERY_THRESHOLD).toBe(10_000);
    expect(qualifiesForFreeNairobiDelivery(9_999, "Westlands")).toBe(false);
    expect(qualifiesForFreeNairobiDelivery(10_000, "Westlands")).toBe(true);
    expect(qualifiesForFreeNairobiDelivery(10_000, "Other Nairobi")).toBe(true);
  });

  it("recognises Nairobi areas and common formatting", () => {
    expect(isNairobiDeliveryZone("Westlands")).toBe(true);
    expect(isNairobiDeliveryZone("Parklands, Nairobi")).toBe(true);
    expect(isNairobiDeliveryZone("Nairobi CBD")).toBe(true);
    expect(isNairobiDeliveryZone("Other Nairobi")).toBe(true);
  });

  it("does not waive delivery outside recognised Nairobi zones", () => {
    expect(isNairobiDeliveryZone("Ruiru")).toBe(false);
    expect(isNairobiDeliveryZone("Kiambu")).toBe(false);
    expect(qualifiesForFreeNairobiDelivery(15_000, "Ruiru")).toBe(false);
  });

  it("does not qualify for invalid or below-threshold subtotals", () => {
    expect(qualifiesForFreeNairobiDelivery(Number.NaN, "Westlands")).toBe(false);
    expect(qualifiesForFreeNairobiDelivery(10_000, "Kiambu")).toBe(false);
  });
});
