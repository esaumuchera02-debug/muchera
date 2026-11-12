import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
export const Route = createFileRoute("/services/design")({
  head: () => ({ meta: [
    { title: "Design Studio — MUCHERA ORIGIN" },
    { name: "description", content: "Logo design, brand identity, editorial and social graphics from MUCHERA ORIGIN in Nairobi." },
    { property: "og:title", content: "Design Studio — MUCHERA ORIGIN" },
    { property: "og:description", content: "Thoughtful graphic design for your brand, print and digital presence." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <DepartmentPage department="design" />,
});