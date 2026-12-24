import { describe, expect, it } from "vitest";
import { wrappedSeason, wrappedTeaserYear } from "@/lib/wrapped-year";

describe("wrappedSeason", () => {
  it("promotes the recap from December to January only", () => {
    expect(wrappedSeason(new Date("2026-11-30T12:00:00Z"))).toBeNull();
    expect(wrappedSeason(new Date("2026-12-01T12:00:00Z"))).toBe(2026);
    expect(wrappedSeason(new Date("2027-01-31T12:00:00Z"))).toBe(2026);
    expect(wrappedSeason(new Date("2027-02-01T12:00:00Z"))).toBeNull();
  });
});


describe("wrappedTeaserYear", () => {
  it("announces the current year's event during November in Nairobi time only", () => {
    expect(wrappedTeaserYear(new Date("2026-11-01T00:00:00Z"))).toBe(2026);
    expect(wrappedTeaserYear(new Date("2026-11-30T20:59:59Z"))).toBe(2026);
    expect(wrappedTeaserYear(new Date("2026-11-30T21:00:00Z"))).toBeNull();
    expect(wrappedTeaserYear(new Date("2026-12-01T00:00:00Z"))).toBeNull();
    expect(wrappedTeaserYear(new Date("2027-10-31T20:59:59Z"))).toBeNull();
  });
});
