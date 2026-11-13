import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
export const Route = createFileRoute("/services/printing/")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Print Studio: Business Cards, Flyers & Bulk Printing — MUCHERA ORIGIN" },
    { name: "description", content: "Explore printing services and request a tailored quote from MUCHERA ORIGIN in Nairobi." },
    { property: "og:title", content: "Print Studio: Business Cards, Flyers & Bulk Printing — MUCHERA ORIGIN" },
    { property: "og:description", content: "Explore printing services at MUCHERA ORIGIN." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { property: "og:url", content: "/services/printing" },
  ], links: [{ rel: "canonical", href: "/services/printing" }] }),
  component: () => <DepartmentPage department="printing" />,
});
