import { createFileRoute } from "@tanstack/react-router";
import { ServicesCatalog } from "@/components/site/ServicesCatalog";
export const Route = createFileRoute("/services/")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Printing, Graphic Design & Motion — MUCHERA ORIGIN" },
    { name: "description", content: "Browse printing, photocopying, stationery, branding, labels, graphic design and video editing in Nairobi." },
    { property: "og:title", content: "Creative Services — MUCHERA ORIGIN" },
    { property: "og:description", content: "Explore our full catalogue and request a tailored quotation in Nairobi." },
    { property: "og:url", content: "/services" },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "/services" }] }),
  component: ServicesCatalog,
});