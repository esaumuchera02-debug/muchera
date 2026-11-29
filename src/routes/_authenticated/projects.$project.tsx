import { createFileRoute, Link } from "@tanstack/react-router";
import { projectQuery, studioAccessQuery } from "@/lib/projects";
import { ClientProjectDetail } from "@/components/site/ClientProjectDetail";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/projects/$project")({
  staticData: { sitemap: false },
  loader: async ({ params, context }) => { await Promise.all([context.queryClient.ensureQueryData(projectQuery(params.project)), context.queryClient.ensureQueryData(studioAccessQuery)]); },
  head: () => { const head = pageHead("/projects", "Project Progress & Delivery | MUCHERA ORIGIN", "Your private creative project brief, studio progress history and delivered files."); return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] }; },
  component: () => <ClientProjectDetail key={Route.useParams().project} id={Route.useParams().project} />,
  errorComponent: () => <section className="container-x py-16"><h1 className="font-display text-3xl">Project unavailable</h1><p className="mt-4 text-muted-foreground">This project may not belong to your account, or it could not be loaded.</p><Button asChild variant="brand" className="mt-6"><Link to="/projects">My projects</Link></Button></section>,
});