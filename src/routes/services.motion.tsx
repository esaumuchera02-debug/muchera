import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/site/DepartmentPage";
export const Route = createFileRoute("/services/motion")({
  head: () => ({ meta: [
    { title: "Motion Studio — MUCHERA ORIGIN" },
    { name: "description", content: "Reels, TikTok, YouTube and promotional video editing from MUCHERA ORIGIN in Nairobi." },
    { property: "og:title", content: "Motion Studio — MUCHERA ORIGIN" },
    { property: "og:description", content: "Video editing, motion graphics and platform-ready stories that move people." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <DepartmentPage department="motion" />,
});