import { describe, expect, it } from "vitest";
import { filterPortfolio, findProject, portfolioProjects } from "@/lib/portfolio";

describe("Portfolio categories and project lookup", () => {
  it("shows every project under All Work", () => {
    expect(filterPortfolio("All Work")).toHaveLength(4);
  });
  it.each(["Branding", "Graphic Design", "Print", "Motion"] as const)("returns only %s projects", category => {
    expect(filterPortfolio(category)).toHaveLength(1);
    expect(filterPortfolio(category).every(project => project.category === category)).toBe(true);
  });
  it("does not resolve unknown project addresses", () => {
    expect(findProject("not-a-project")).toBeUndefined();
  });
  it("keeps all unavailable real work explicitly marked as placeholders", () => {
    expect(portfolioProjects.every(project => project.placeholder)).toBe(true);
  });
});