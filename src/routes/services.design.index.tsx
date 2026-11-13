import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
export const Route = createFileRoute("/services/design/")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Design Studio: Logos, Branding & Print Artwork — MUCHERA ORIGIN" },
    { name: "description", content: "Explore design services and request a tailored quote from MUCHERA ORIGIN in Nairobi." },
    { property: "og:title", content: "Design Studio: Logos, Branding & Print Artwork — MUCHERA ORIGIN" },
    { property: "og:description", content: "Explore design services at MUCHERA ORIGIN." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { property: "og:url", content: "/services/design" },
  ], links: [{ rel: "canonical", href: "/services/design" }] }),
  component: () => <DepartmentPage department="design" />,
});
