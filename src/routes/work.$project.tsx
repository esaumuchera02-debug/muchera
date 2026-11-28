import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { findProject } from "@/lib/portfolio";
import { ProjectDetailPage } from "@/components/site/ProjectDetailPage";
import { Button } from "@/components/ui/button";
import { shareImages } from "@/lib/share-images";

export const Route = createFileRoute("/work/$project")({
  staticData: { sitemap: true },
  loader: ({ params }) => {
    const project = findProject(params.project);
    if (!project) throw notFound();
    return { project };
  },
  head: ({ loaderData }) => {
    const project = loaderData?.project;
    if (!project) return { meta: [{ title: "Project unavailable — MUCHERA ORIGIN" }, { name: "robots", content: "noindex" }] };
    const path = `/work/${project.slug}`;
    return {
      ...pageHead(path, `${project.title} — Concept | MUCHERA ORIGIN`, project.description, "article", shareImages[project.slug]),
      scripts: schemaScript(breadcrumbs({ name: "Our Work", path: "/work" }, { name: project.title, path })),
    };
  },
  component: ProjectRoute,
  notFoundComponent: () => <section className="container-x py-20"><h1 className="font-display text-4xl">Project not found.</h1><Button asChild variant="brand" className="mt-8"><Link to="/work">Back to Our Work</Link></Button></section>,
  errorComponent: () => <section className="container-x py-20"><h1 className="font-display text-3xl">This project could not be loaded.</h1><Button asChild variant="brand" className="mt-8"><Link to="/work">Back to Our Work</Link></Button></section>,
});

function ProjectRoute() {
  return <ProjectDetailPage project={Route.useLoaderData().project} />;
}