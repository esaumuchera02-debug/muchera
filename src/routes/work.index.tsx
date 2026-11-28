import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { PortfolioPage } from "@/components/site/PortfolioPage";
import { shareImages } from "@/lib/share-images";

export const Route = createFileRoute("/work/")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead("/work", "Design, Print & Motion Portfolio | MUCHERA ORIGIN", "Explore clearly labelled branding, graphic design, print and motion concepts from MUCHERA ORIGIN in Nairobi.", "website", shareImages["work"]),
    scripts: schemaScript(breadcrumbs({ name: "Our Work", path: "/work" })),
  }),
  component: PortfolioPage,
});