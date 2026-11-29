import { describe, expect, it } from "vitest";
import { serviceTurnaround } from "@/lib/service-turnaround";

describe("Confirmed service turnaround", () => {
  it("offers same-day banner printing with a separately charged rush order", () => {
    expect(serviceTurnaround("printing", "roll-up-banner-printing")).toEqual({ label: "Same-day printing", condition: "Rush orders at an extra fee" });
  });
  it("keeps the existing 24-hour printing rush option restricted to Nairobi with an extra fee", () => {
    expect(serviceTurnaround("printing", "flyer-printing")).toEqual({ label: "Rush 24 hrs available", condition: "Nairobi only · extra fee" });
  });
  it("does not invent turnaround for design or quote-only printing", () => {
    expect(serviceTurnaround("design", "roll-up-banners")).toBeUndefined();
    expect(serviceTurnaround("printing", "custom-printing")).toBeUndefined();
    expect(serviceTurnaround("printing", "lamination")).toBeUndefined();
  });
});