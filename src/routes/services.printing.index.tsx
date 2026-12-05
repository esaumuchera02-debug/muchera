import { breadcrumbs, pageHead, schemaScript, studioSchema } from "@/lib/seo";\nimport { serviceCollectionSchema } from "@/lib/service-catalog";
import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
import { shareImages } from "@/lib/share-images";
export const Route = createFileRoute("/services/printing/")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead("/services/printing", "Printing & Photocopying in Ngara, Nairobi | MUCHERA ORIGIN", "Printing and photocopying in Ngara, Nairobi for documents, CVs, assignments and bulk orders. Compare colour and black-and-white prices; order on WhatsApp.", "website", shareImages["printing"]),
    scripts: schemaScript(studioSchema, serviceCollectionSchema("printing"), breadcrumbs({ name: "Services", path: "/services" }, { name: "Print Studio", path: "/services/printing" })),
  }),
  component: () => <DepartmentPage department="printing" />,
});
