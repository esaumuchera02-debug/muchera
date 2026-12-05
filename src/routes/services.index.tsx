import { breadcrumbs, pageHead, schemaScript, studioSchema } from "@/lib/seo";\nimport { serviceCollectionSchema } from "@/lib/service-catalog";
import { createFileRoute } from "@tanstack/react-router";
import { ServicesCatalog } from "@/components/site/ServicesCatalog";
import { shareImages } from "@/lib/share-images";
export const Route = createFileRoute("/services/")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead("/services", "Design, Printing & Video Services Catalogue | MUCHERA ORIGIN", "Compare design, printing and video editing services in Nairobi. Browse the catalogue for rates, finishing options and links to request a quote.", "website", shareImages["services"]),
    scripts: schemaScript(studioSchema, serviceCollectionSchema(), breadcrumbs({ name: "Services", path: "/services" })),
  }),
  component: ServicesCatalog,
});