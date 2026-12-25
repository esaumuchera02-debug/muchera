import { describe, expect, it } from "vitest";
import { normalizeProjectQuoteLineItems } from "@/lib/project-quote-line-items";

describe("itemized Muchera project quotes", () => {
  it("normalizes descriptions and calculates quantity times rate", () => {
    expect(normalizeProjectQuoteLineItems([
      { description: " Logo design ", quantity: "1", unitPrice: "12000" },
      { description: "Business cards", quantity: "100", unitPrice: "15" },
    })).toEqual({
      items: [
        { description: "Logo design", quantity: 1, unit_price: 12000 },
        { description: "Business cards", quantity: 100, unit_price: 15 },
      ],
      total: 13500,
    });
  });

  it("rejects empty, oversized and incomplete quote items", () => {
    expect(() => normalizeProjectQuoteLineItems([])).toThrow("Add between 1 and 30 quote items.");
    expect(() => normalizeProjectQuoteLineItems([{ description: "", quantity: 1, unitPrice: 100 }])).toThrow("needs a description");
    expect(() => normalizeProjectQuoteLineItems([{ description: "Design", quantity: 0, unitPrice: 100 }])).toThrow("whole-number quantity");
    expect(() => normalizeProjectQuoteLineItems([{ description: "Design", quantity: 1, unitPrice: 0 }])).toThrow("whole-number rate");
  });

  it("rejects fractional values and totals outside the supported range", () => {
    expect(() => normalizeProjectQuoteLineItems([{ description: "Design", quantity: 1.5, unitPrice: 100 }])).toThrow("whole-number quantity");
    expect(() => normalizeProjectQuoteLineItems([{ description: "Design", quantity: 100000, unitPrice: 100000000 }])).toThrow("outside the supported range");
  });
});
