import { createFileRoute, Outlet } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/projects")({ staticData: { sitemap: false }, head: () => pageHead("/projects", "Client Projects | MUCHERA ORIGIN", "Private project briefs, studio progress updates and delivery for MUCHERA ORIGIN clients."), component: Outlet });