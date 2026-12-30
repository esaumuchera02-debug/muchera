import { breadcrumbs, pageHead, schemaScript, studioSchema } from "@/lib/seo";
import { serviceCollectionSchema } from "@/lib/service-catalog";
import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
import { shareImages } from "@/lib/share-images";

export const Route = createFileRoute("/services/printing/")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead(
      "/services/printing",
      "Printing Services in Nairobi | MUCHERA ORIGIN",
      "Explore business printing, photocopying, bulk printing, stationery and finishing services from MUCHERA ORIGIN in Nairobi. Compare options and request a quote.",
      "website",
      shareImages["services"],
    ),
    scripts: schemaScript(
      studioSchema,
      serviceCollectionSchema("printing"),
      breadcrumbs(
        { name: "Services", path: "/services" },
        { name: "Print Studio", path: "/services/printing" },
      ),
    ),
  }),
  component: () => <DepartmentPage department="printing" />,
});
