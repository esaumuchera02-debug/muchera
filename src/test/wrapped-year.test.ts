import { describe, expect, it } from "vitest";
import { wrappedPeriod } from "@/lib/wrapped-year";

describe("wrappedPeriod", () => {
  it("opens the new recap at midnight on 1 December, Nairobi time", () => {
    expect(wrappedPeriod(new Date("2027-11-30T20:59:59Z")).year).toBe(2026);
    expect(wrappedPeriod(new Date("2027-11-30T21:00:00Z")).year).toBe(2027);
  });

  it("keeps the previous year up through January", () => {
    expect(wrappedPeriod(new Date("2027-01-15T12:00:00Z")).year).toBe(2026);
  });

  it("bounds the year on Nairobi midnight", () => {
    const { start, end } = wrappedPeriod(new Date("2026-12-23T06:00:00Z"));
    expect(start).toBe("2025-12-31T21:00:00.000Z");
    expect(end).toBe("2026-12-31T21:00:00.000Z");
  });
});
