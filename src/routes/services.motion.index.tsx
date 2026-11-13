import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
export const Route = createFileRoute("/services/motion/")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Motion Studio: Reels, TikTok & YouTube Editing — MUCHERA ORIGIN" },
    { name: "description", content: "Explore motion services and request a tailored quote from MUCHERA ORIGIN in Nairobi." },
    { property: "og:title", content: "Motion Studio: Reels, TikTok & YouTube Editing — MUCHERA ORIGIN" },
    { property: "og:description", content: "Explore motion services at MUCHERA ORIGIN." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { property: "og:url", content: "/services/motion" },
  ], links: [{ rel: "canonical", href: "/services/motion" }] }),
  component: () => <DepartmentPage department="motion" />,
});
