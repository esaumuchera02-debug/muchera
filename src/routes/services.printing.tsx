import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
export const Route = createFileRoute("/services/printing")({
  head: () => ({ meta: [
    { title: "Print Studio — MUCHERA ORIGIN" },
    { name: "description", content: "Business cards, flyers, documents, bulk printing and A3/A4 lamination in Nairobi. Request a quote from MUCHERA ORIGIN." },
    { property: "og:title", content: "Print Studio — MUCHERA ORIGIN" },
    { property: "og:description", content: "Professional printing, paper and finishing for business and everyday projects." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <DepartmentPage department="printing" />,
});