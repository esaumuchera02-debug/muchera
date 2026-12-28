import { contact } from "./site";

export const siteOrigin = "https://muchera.co.ke";
export const studioName = "MUCHERA ORIGIN";
export const studioId = `${siteOrigin}/#studio`;

type PageMeta = { title?: string; name?: string; property?: string; content?: string };
type PageHead = { meta: PageMeta[]; links: { rel: string; href: string }[] };

export function pageHead(path: string, title: string, description: string, type = "website", image?: string): PageHead {
  const url = `${siteOrigin}${path}`;
  return {
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: type }, { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
      ...socialImageMeta(image),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function socialImageMeta(image?: string) {
  if (!image) return [];
  const url = new URL(image, siteOrigin).href;
  if (!url.startsWith("https://")) return [];
  return [
    { property: "og:image", content: url },
    { name: "twitter:image", content: url },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
  ];
}

export type Crumb = { name: string; path: string };

export function breadcrumbs(...items: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...items].map(({ name, path }, i) => ({
      "@type": "ListItem", position: i + 1, name, item: `${siteOrigin}${path}`,
    })),
  };
}

export function schemaScript(...nodes: object[]) {
  return [{
    type: "application/ld+json",
    children: JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c"),
  }];
}

export const nairobi = { "@type": "City", name: "Nairobi", containedInPlace: { "@type": "Country", name: "Kenya" } };

export const studioSchema = {
  "@type": ["LocalBusiness", "Organization"],
  "@id": studioId,
  name: studioName,
  url: `${siteOrigin}/`,
  telephone: contact.phone.replace(/\s/g, ""),
  description: "Creative studio in Ngara, Nairobi offering printing, photocopying, business stationery, graphic design and video editing.",
  address: { "@type": "PostalAddress", addressLocality: "Ngara, Nairobi", addressCountry: "KE" },
  areaServed: nairobi,
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Printing and photocopying in Ngara, Nairobi",
    itemListElement: [
      ["Document Printing", "document-printing"],
      ["Photocopying", "photocopying"],
      ["Bulk Printing", "bulk-printing"],
      ["Bulk Photocopying", "bulk-photocopying"],
      ["Colour Printing", "colour-printing"],
      ["A3 Printing", "a3-printing"],
      ["Photo Printing", "photo-printing"],
      ["Lamination", "lamination"],
    ].map(([name, slug]) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service", name,
        url: `${siteOrigin}/services/printing/${slug}`,
        areaServed: nairobi,
        provider: { "@id": studioId },
      },
    })),
  },
};

export const websiteSchema = {
  "@type": "WebSite",
  "@id": `${siteOrigin}/#website`,
  name: studioName,
  url: `${siteOrigin}/`,
  inLanguage: "en-KE",
  publisher: { "@id": studioId },
};