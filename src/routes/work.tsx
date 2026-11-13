import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/work")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Our Work — MUCHERA ORIGIN" },
      { name: "description", content: "Portfolio of brand, print and motion projects by MUCHERA ORIGIN." },
      { property: "og:title", content: "Our Work — MUCHERA ORIGIN" },
      { property: "og:description", content: "Portfolio of brand, print and motion projects by MUCHERA ORIGIN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Outlet,
});
