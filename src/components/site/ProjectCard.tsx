import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { portfolioProjects, type PortfolioProject } from "@/lib/portfolio";

const servicePaths = { Motion: "/services/motion", Design: "/services/design", Print: "/services/printing" } as const;

export function ProjectCard({ project }: { project: PortfolioProject }) {
  const hasStaticDetail = portfolioProjects.some(item => item.slug === project.slug);
  return <article className="group min-w-0">
    {project.video ? <div className="relative overflow-hidden rounded-lg bg-ink">
      <video controls playsInline preload="metadata" poster={project.image || undefined} className="aspect-[6/5] w-full object-contain" aria-label={`Video preview: ${project.title}`}>
        <source src={project.video} />
        Your browser does not support embedded video.
      </video>
      <span className="pointer-events-none absolute left-4 top-4 bg-paper px-3 py-2 text-xs font-medium">{project.category} · {project.serviceType}</span>
    </div> : <Link to="/work/$project" params={{ project: project.slug }} aria-label={`View ${project.title}`} className="relative block overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-service-accent">
      <img src={project.image} alt={project.alt} width={1200} height={1000} loading="lazy" className="aspect-[6/5] w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.03]" />
      <span className="absolute left-4 top-4 bg-paper px-3 py-2 text-xs font-medium">{project.category} · {project.serviceType}</span>
      <span className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-paper text-ink"><ArrowUpRight className="h-5 w-5" /></span>
    </Link>}
    <div className="mt-5 flex items-start justify-between gap-4"><h2 className="font-display text-2xl leading-tight">{hasStaticDetail ? <Link to="/work/$project" params={{ project: project.slug }}>{project.title}</Link> : project.title}</h2>{project.rating && <span className="shrink-0 pt-1 text-xs text-muted-foreground">{project.rating.toFixed(1)} / 5</span>}</div>
    <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">{project.description}</p>
    {project.period && <p className="mt-3 text-xs text-muted-foreground">{project.period}{project.earnings ? ` · ${project.earnings}` : ""}</p>}
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
      <a href={servicePaths[project.serviceType]} className="inline-flex items-center gap-2 text-sm font-semibold text-service-accent hover:underline">Order something like this <ArrowUpRight className="h-3.5 w-3.5" /></a>
      {project.upworkUrl && <a href={project.upworkUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-service-accent hover:underline">View on Upwork <ExternalLink className="h-3.5 w-3.5" /></a>}
    </div>
  </article>;
}
