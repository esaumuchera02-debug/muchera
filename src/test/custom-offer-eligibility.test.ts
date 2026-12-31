import { describe, expect, it } from "vitest";
import { isOfferPayable } from "@/lib/custom-offer-eligibility";

const now = Date.parse("2026-12-31T12:00:00Z");

describe("custom offer payment eligibility", () => {
  it("allows open offers that have not expired", () => {
    expect(isOfferPayable({ status: "accepted", expires_at: null }, now)).toBe(true);
    expect(isOfferPayable({ status: "partially_paid", expires_at: "2027-01-01T00:00:00Z" }, now)).toBe(true);
  });

  it("refuses expired or closed offers", () => {
    expect(isOfferPayable({ status: "accepted", expires_at: "2026-12-31T12:00:00Z" }, now)).toBe(false);
    expect(isOfferPayable({ status: "declined", expires_at: null }, now)).toBe(false);
  });
});
