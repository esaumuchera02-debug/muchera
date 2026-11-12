import { describe, expect, it } from "vitest";
import { printConfigs } from "@/lib/print-configs";
import { bulkCalculatorRates } from "@/lib/service-prices";
describe("Reference binding options on both bulk services", () => {
  for (const slug of ["bulk-printing", "bulk-photocopying"]) {
    it(`${slug} offers the reference binding types`, () => {
      expect(printConfigs[slug]?.binding).toEqual(["No binding", "Tape binding", "Thread binding", "Spiral comb binding"]);
    });
  }
  it("uses tape at KES 50 per document copy", () => { expect(bulkCalculatorRates.bindings.tape.fee).toBe(50); });
  it("uses thread at KES 300 per document copy", () => { expect(bulkCalculatorRates.bindings.thread.fee).toBe(300); });
  it("uses spiral comb at KES 150 per document copy", () => { expect(bulkCalculatorRates.bindings.spiral.fee).toBe(150); });
});