import { createFileRoute, Link } from "@tanstack/react-router";
import { projectQuery, studioAccessQuery } from "@/lib/projects";
import { ClientProjectDetail } from "@/components/site/ClientProjectDetail";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { z } from "zod";
export const Route = createFileRoute("/_authenticated/projects/$project")({
  staticData: { sitemap: false },
  validateSearch: z.object({ source: z.enum(["connect"]).optional() }).catch({}),
  loader: async ({ params, context }) => {
    const [project] = await Promise.all([
      context.queryClient.ensureQueryData(projectQuery(params.project)),
      context.queryClient.ensureQueryData(studioAccessQuery),
    ]);
    return { project };
  },
  head: ({ loaderData }) => {
    const project = loaderData?.project;
    const title = project ? `${project.title} | Project Updates & Delivery | MUCHERA ORIGIN` : "Private Project Workspace | MUCHERA ORIGIN";
    const description = project
      ? `Your private project workspace for ${project.title}: follow studio progress, review updates, pay invoices and download delivered files.`
      : "Your private MUCHERA ORIGIN project workspace for progress updates, invoice payments and delivered files.";
    const head = pageHead(`/projects/${project?.id ?? "$project"}`, title, description);
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  component: () => <ClientProjectDetail key={Route.useParams().project} id={Route.useParams().project} hideWorkroomFromConnect={Route.useSearch().source === "connect"} />,
  errorComponent: () => <section className="container-x py-16"><h1 className="font-display text-3xl">Project unavailable</h1><p className="mt-4 text-muted-foreground">This project may not belong to your account, or it could not be loaded.</p><Button asChild variant="brand" className="mt-6"><Link to="/projects">My projects</Link></Button></section>,
});