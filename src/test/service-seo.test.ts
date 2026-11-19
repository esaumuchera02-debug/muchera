import { describe, expect, it } from "vitest";
import { serviceCatalog, serviceHead } from "@/lib/service-catalog";
import { serviceEditorial } from "@/lib/service-editorial";

const bySlug = new Map(serviceCatalog.map((service) => [service.slug, service]));

describe("Public service search rules", () => {
  it("uses the preferred domain for every service canonical and Open Graph URL", () => {
    for (const service of serviceCatalog) {
      const officialUrl = `https://muchera.co.ke/services/${service.department}/${service.slug}`;
      const head = serviceHead(service);
      expect(head.links).toEqual([{ rel: "canonical", href: officialUrl }]);
      expect(head.meta).toContainEqual({ property: "og:url", content: officialUrl });
    }
  });

  it("gives every existing service a unique title and description", () => {
    for (const field of ["title", "description"] as const) {
      const values = serviceCatalog.map((service) => {
        const head = serviceHead(service);
        return field === "title" ? head.meta.find((entry) => entry.title)?.title : head.meta.find((entry) => entry.name === "description")?.content;
      });
      expect(values.every(Boolean)).toBe(true);
      expect(new Set(values).size).toBe(serviceCatalog.length);
    }
  });

  it("covers all existing services and links only to other existing services", () => {
    expect(Object.keys(serviceEditorial).sort()).toEqual([...bySlug.keys()].sort());
    for (const [slug, info] of Object.entries(serviceEditorial)) {
      const related = info[6];
      expect(related.length).toBeGreaterThanOrEqual(2);
      expect(related.every((target) => target !== slug && bySlug.has(target))).toBe(true);
    }
  });

  it("treats the legacy phone accessory enquiry as a listing, not a creative service", () => {
    const scripts = serviceHead(bySlug.get("phone-accessories")).scripts ?? [];
    expect(scripts.map((script) => JSON.parse(script.children)["@graph"].map((node: { "@type": string }) => node["@type"]))).toEqual([["BreadcrumbList"]]);
  });
});
