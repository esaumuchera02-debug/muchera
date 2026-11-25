import { breadcrumbs, pageHead, schemaScript, studioSchema } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
export const Route = createFileRoute("/services/printing/")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead("/services/printing", "Printing & Photocopying in Ngara, Nairobi | MUCHERA ORIGIN", "Printing and photocopying in Ngara, Nairobi for documents, CVs, assignments and bulk orders. Compare colour and black-and-white prices; order on WhatsApp."),
    scripts: schemaScript(studioSchema, breadcrumbs({ name: "Services", path: "/services" }, { name: "Print Studio", path: "/services/printing" })),
  }),
  component: () => <DepartmentPage department="printing" />,
});
