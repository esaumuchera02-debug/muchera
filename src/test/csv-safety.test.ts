import { describe, expect, it } from "vitest";
import { escapeCsvCell } from "@/lib/csv-safety";

describe("escapeCsvCell", () => {
  it("quotes ordinary values and doubles embedded quotes", () => {
    expect(escapeCsvCell('A "quoted" name')).toBe('"A ""quoted"" name"');
  });

  it.each(["=1+1", "+SUM(A1:A2)", "-1+2", "@SUM(A1)", "  =1+1", "\t=1+1", "\r=1+1"])(
    "neutralizes spreadsheet formulas beginning with %s",
    value => expect(escapeCsvCell(value)).toBe(`"'${value}"`),
  );

  it("keeps empty values safe", () => {
    expect(escapeCsvCell(null)).toBe('""');
  });
});
