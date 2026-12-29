import { describe, expect, it } from "vitest";
import { serviceCatalog, serviceHead } from "@/lib/service-catalog";
import { portfolioProjects } from "@/lib/portfolio";
import { shareImages } from "@/lib/share-images";
import { pageHead } from "@/lib/seo";

describe("Page-specific social photos", () => {
  it("supplies a distinct absolute HTTPS photo for every service", () => {
    const urls = serviceCatalog.map(service => {
      const meta = serviceHead(service).meta;
      const image = meta.find(tag => tag.property === "og:image")?.content;
      expect(image).toMatch(/^https:\/\/muchera\.co\.ke\/__l5e\/assets-v1\//);
      expect(meta.find(tag => tag.name === "twitter:image")?.content).toBe(image);
      return image;
    });
    expect(new Set(urls).size).toBe(serviceCatalog.length);
  });
  it("supplies distinct HTTPS project previews", () => {
    const urls = portfolioProjects.map(project => {
      const meta = pageHead(`/work/${project.slug}`, project.title, project.description, "article", shareImages[project.slug]).meta;
      const image = meta.find(tag => tag.property === "og:image")?.content;
      expect(image).toMatch(/^https:\/\//);
      expect(meta.find(tag => tag.name === "twitter:image")?.content).toBe(image);
      return image;
    });
    expect(new Set(urls).size).toBe(portfolioProjects.length);
  });
});