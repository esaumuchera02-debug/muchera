import { createFileRoute } from "@tanstack/react-router";
import { ServicesOverview } from "./services";
export const Route = createFileRoute("/services/")({
  head: () => ({ meta: [
    { title: "Creative Services — MUCHERA ORIGIN" },
    { name: "description", content: "Explore graphic design, professional printing and video editing services at MUCHERA ORIGIN, Nairobi." },
    { property: "og:title", content: "Creative Services — MUCHERA ORIGIN" },
    { property: "og:description", content: "Three creative departments. Design, print and motion under one roof." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ServicesOverview,
});