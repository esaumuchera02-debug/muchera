import { createFileRoute } from "@tanstack/react-router";
import { PortfolioPage } from "@/components/site/PortfolioPage";

export const Route = createFileRoute("/work/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Our Work — Design, Print & Motion | MUCHERA ORIGIN" },
      { name: "description", content: "Explore clearly labelled branding, graphic design, print and motion concepts from MUCHERA ORIGIN in Nairobi." },
      { property: "og:title", content: "Our Work — MUCHERA ORIGIN Portfolio" },
      { property: "og:description", content: "Branding, graphic design, print and motion concept studies from an independent creative studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/work" }],
  }),
  component: PortfolioPage,
});