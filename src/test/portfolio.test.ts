import { describe, expect, it } from "vitest";
import { filterPortfolio, findProject, portfolioProjects, upworkReviews } from "@/lib/portfolio";

describe("Portfolio categories and project lookup", () => {
  it("shows all three real projects under All Work", () => {
    expect(filterPortfolio("All Work")).toHaveLength(3);
  });
  it("separates client commissions from personal work", () => {
    expect(filterPortfolio("Client Work")).toHaveLength(2);
    expect(filterPortfolio("Personal Projects")).toHaveLength(1);
    expect(filterPortfolio("Personal Projects").at(0)?.title).toContain("Upwork");
  });
  it("keeps the podcast client review and rating intact", () => {
    const podcast = findProject("tiktok-podcast-recap-editing");
    expect(podcast?.rating).toBe(5);
    expect(podcast?.review).toContain("Esau made this experience very seamless.");
  });
  it("includes supplied Upwork feedback without inventing missing review text", () => {
    expect(upworkReviews).toHaveLength(3);
    expect(upworkReviews.at(0)?.title).toContain("Podcast");
    expect(upworkReviews.at(0)?.rating).toBe(5);
    expect(upworkReviews.at(0)?.quote).toContain("Esau made this experience very seamless.");
    expect(upworkReviews.at(1)?.rating).toBe(4);
    expect(upworkReviews.at(1)?.quote).toBe("Good Work but difficult to communicate with");
    expect(upworkReviews.at(2)?.rating).toBe(5);
    expect(upworkReviews.at(2)?.quote).toBeUndefined();
  });
  it("does not resolve unknown project addresses", () => {
    expect(findProject("not-a-project")).toBeUndefined();
  });
  it("does not mark the supplied real projects as placeholders", () => {
    expect(portfolioProjects.every(project => !project.placeholder)).toBe(true);
  });
});
