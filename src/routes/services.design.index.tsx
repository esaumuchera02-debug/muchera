import { breadcrumbs, pageHead, schemaScript, studioSchema } from "@/lib/seo";\nimport { serviceCollectionSchema } from "@/lib/service-catalog";
import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
import { shareImages } from "@/lib/share-images";
export const Route = createFileRoute("/services/design/")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead("/services/design", "Graphic Design Services in Nairobi | MUCHERA ORIGIN", "Request graphic design in Nairobi for logos, visual identities, flyers, menus, company profiles and social artwork. Find a service and share your brief.", "website", shareImages["design"]),
    scripts: schemaScript(studioSchema, serviceCollectionSchema("design"), breadcrumbs({ name: "Services", path: "/services" }, { name: "Design Studio", path: "/services/design" })),
  }),
  component: () => <DepartmentPage department="design" />,
});
