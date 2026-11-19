import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
export const Route = createFileRoute("/services/printing/")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead("/services/printing", "Printing Services in Nairobi | MUCHERA ORIGIN", "Compare Nairobi printing services for business cards, flyers, documents, photos and bulk jobs. Check prices and finishing options before ordering."),
    scripts: schemaScript(breadcrumbs({ name: "Services", path: "/services" }, { name: "Print Studio", path: "/services/printing" })),
  }),
  component: () => <DepartmentPage department="printing" />,
});
