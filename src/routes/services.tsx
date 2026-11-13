import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/services")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Services — MUCHERA ORIGIN" },
      { name: "description", content: "Graphic design, professional printing and video production by MUCHERA ORIGIN." },
      { property: "og:title", content: "Services — MUCHERA ORIGIN" },
      { property: "og:description", content: "Graphic design, professional printing and video production by MUCHERA ORIGIN." },
    ],
  }),
  component: Outlet,
});
