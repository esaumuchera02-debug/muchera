import { createFileRoute, Outlet } from "@tanstack/react-router";
export const Route = createFileRoute("/services/printing")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Printing Services in Nairobi | MUCHERA ORIGIN" },
    { name: "description", content: "Business cards, flyers, documents, bulk printing and A3/A4 lamination in Nairobi. Request a quote from MUCHERA ORIGIN." },
    { property: "og:title", content: "Printing Services in Nairobi | MUCHERA ORIGIN" },
    { property: "og:description", content: "Professional printing, paper and finishing for business and everyday projects." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Outlet,
});