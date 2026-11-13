import { createFileRoute, Outlet } from "@tanstack/react-router";
export const Route = createFileRoute("/services/design")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Graphic Design Services in Nairobi | MUCHERA ORIGIN" },
    { name: "description", content: "Logo design, brand identity, editorial and social graphics from MUCHERA ORIGIN in Nairobi." },
    { property: "og:title", content: "Graphic Design Services in Nairobi | MUCHERA ORIGIN" },
    { property: "og:description", content: "Thoughtful graphic design for your brand, print and digital presence." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Outlet,
});