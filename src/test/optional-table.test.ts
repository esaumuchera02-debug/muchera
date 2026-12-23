import { describe, expect, it } from "vitest";
import { optionalTable } from "@/lib/optional-table";

describe("optionalTable", () => {
  it("returns no rows when the table does not exist", () => {
    expect(optionalTable({ data: null, error: { code: "PGRST205" } })).toEqual({
      data: [],
      error: null,
    });
  });

  it("keeps other errors", () => {
    const result = { data: null, error: { code: "42501" } };
    expect(optionalTable(result)).toBe(result);
  });
});
