import { describe, expect, it } from "vitest";
import { serviceCatalog, serviceHead } from "@/lib/service-catalog";
import { serviceEditorial } from "@/lib/service-editorial";
import { serviceFaqs } from "@/lib/service-faqs";
import { studioSchema } from "@/lib/seo";
import { contact } from "@/lib/site";

const bySlug = new Map(serviceCatalog.map((service) => [service.slug, service]));

describe("Public service search rules", () => {
  it("uses the confirmed Ngara location without inventing a precise address or map pin", () => {
    expect(contact.location).toBe("Ngara, Nairobi, Kenya");
    expect(studioSchema.address).toEqual({ "@type": "PostalAddress", addressLocality: "Ngara, Nairobi", addressCountry: "KE" });
    expect(studioSchema).not.toHaveProperty("geo");
    expect(studioSchema.address).not.toHaveProperty("streetAddress");
  });

  it("links local printing offers to existing printing services", () => {
    const offers = studioSchema.hasOfferCatalog.itemListElement;
    expect(offers).toHaveLength(7);
    for (const { itemOffered } of offers) {
      const slug = itemOffered.url.split("/").at(-1);
      expect(slug ? bySlug.get(slug)?.department : undefined).toBe("printing");
      expect(itemOffered.provider["@id"]).toBe("https://muchera.co.ke/#studio");
      expect(itemOffered.areaServed.name).toBe("Nairobi");
    }
  });

  it("uses the preferred domain for every service canonical and Open Graph URL", () => {
    for (const service of serviceCatalog) {
      const officialUrl = `https://muchera.co.ke/services/${service.department}/${service.slug}`;
      const head = serviceHead(service);
      expect("links" in head ? head.links : undefined).toEqual([{ rel: "canonical", href: officialUrl }]);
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

  it("provides a Nairobi near-me FAQ for every catalogue service", () => {
    for (const service of serviceCatalog) {
      const faqs = serviceFaqs(service);
      expect(faqs.length).toBeGreaterThanOrEqual(5);
      expect(faqs[0]?.question.toLowerCase()).toContain("near me in nairobi");
      expect(faqs[0]?.answer).toContain("Ngara");
    }
  });

  it("registers ready-made print bundles as a fully indexed printing service", () => {
    const service = bySlug.get("print-bundles-and-packages");
    expect(service?.department).toBe("printing");
    expect(service?.features).toHaveLength(3);
    expect(serviceHead(service).meta).toContainEqual({ property: "og:url", content: "https://muchera.co.ke/services/printing/print-bundles-and-packages" });
    expect(serviceFaqs(service!).some(faq => faq.question.includes("bundles"))).toBe(true);
  });

  it("treats the legacy phone accessory enquiry as a listing, not a creative service", () => {
    const head0 = serviceHead(bySlug.get("phone-accessories"));
    const scripts: { children: string }[] = "scripts" in head0 ? head0.scripts : [];
    const graph = scripts.flatMap(script => JSON.parse(script.children)["@graph"] as Array<{ "@type": string | string[] }>);
    expect(graph).toHaveLength(2);
    expect(graph[0]?.["@type"]).toEqual(["LocalBusiness", "Organization"]);
    expect(graph[1]?.["@type"]).toBe("BreadcrumbList");
    expect(graph.some(node => node["@type"] === "Service" || node["@type"] === "FAQPage")).toBe(false);
  });
});
