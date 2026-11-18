import { contact } from "./site";

export const siteOrigin = "https://muchera.co.ke";
export const studioName = "MUCHERA ORIGIN";
export const studioId = `${siteOrigin}/#studio`;

export function pageHead(path: string, title: string, description: string, type = "website") {
  const url = `${siteOrigin}${path}`;
  return {
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: type }, { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: url }],
  };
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
  address: { "@type": "PostalAddress", addressLocality: "Nairobi", addressCountry: "KE" },
  areaServed: nairobi,
};

export const websiteSchema = {
  "@type": "WebSite",
  "@id": `${siteOrigin}/#website`,
  name: studioName,
  url: `${siteOrigin}/`,
  inLanguage: "en-KE",
  publisher: { "@id": studioId },
};