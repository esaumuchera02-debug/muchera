import { describe, expect, it } from "vitest";
import { wrappedSeason } from "@/lib/wrapped-year";

describe("wrappedSeason", () => {
  it("promotes the recap from December to January only", () => {
    expect(wrappedSeason(new Date("2026-11-30T12:00:00Z"))).toBeNull();
    expect(wrappedSeason(new Date("2026-12-01T12:00:00Z"))).toBe(2026);
    expect(wrappedSeason(new Date("2027-01-31T12:00:00Z"))).toBe(2026);
    expect(wrappedSeason(new Date("2027-02-01T12:00:00Z"))).toBeNull();
  });
});
