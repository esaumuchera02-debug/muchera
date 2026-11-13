import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { findProject } from "@/lib/portfolio";
import { ProjectDetailPage } from "@/components/site/ProjectDetailPage";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/work/$project")({
  staticData: { sitemap: true },
  loader: ({ params }) => {
    const project = findProject(params.project);
    if (!project) throw notFound();
    return { project };
  },
  head: ({ params, loaderData }) => {
    const title = loaderData ? `${loaderData.project.title} — Concept | MUCHERA ORIGIN` : "Project unavailable — MUCHERA ORIGIN";
    const description = loaderData?.project.description ?? "Explore MUCHERA ORIGIN's portfolio of design, print and motion concepts.";
    return {
      meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" }, { property: "og:url", content: `/work/${params.project}` }, ...(!loaderData ? [{ name: "robots", content: "noindex" }] : [])],
      links: loaderData ? [{ rel: "canonical", href: `/work/${params.project}` }] : [],
    };
  },
  component: ProjectRoute,
  notFoundComponent: () => <section className="container-x py-20"><h1 className="font-display text-4xl">Project not found.</h1><Button asChild variant="brand" className="mt-8"><Link to="/work">Back to Our Work</Link></Button></section>,
  errorComponent: () => <section className="container-x py-20"><h1 className="font-display text-3xl">This project could not be loaded.</h1><Button asChild variant="brand" className="mt-8"><Link to="/work">Back to Our Work</Link></Button></section>,
});

function ProjectRoute() {
  return <ProjectDetailPage project={Route.useLoaderData().project} />;
}