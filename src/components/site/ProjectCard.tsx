import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Play } from "lucide-react";
import type { PortfolioProject } from "@/lib/portfolio";

export function ProjectCard({ project }: { project: PortfolioProject }) {
  return <article className="group min-w-0">
    <Link to="/work/$project" params={{ project: project.slug }} aria-label={`View ${project.title}`} className="relative block overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-service-accent">
      <img src={project.image} alt={project.alt} width={1200} height={1000} loading="lazy" className="aspect-[6/5] w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.03]" />
      <span className="absolute left-4 top-4 bg-paper px-3 py-2 text-xs font-medium">Concept placeholder</span>
      <span className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-paper text-ink"><ArrowUpRight className="h-5 w-5" /></span>
    </Link>
    <div className="mt-5 flex items-start justify-between gap-4"><h2 className="font-display text-2xl leading-tight"><Link to="/work/$project" params={{ project: project.slug }}>{project.title}</Link></h2><span className="shrink-0 pt-1 text-xs text-muted-foreground">{project.category}</span></div>
    <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">{project.description}</p>
    {project.video && <details className="mt-4 border-t border-line pt-4"><summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-service-accent"><Play className="h-4 w-4" />Motion concept preview</summary><video controls playsInline preload="none" poster={project.image} aria-label={`${project.title} concept preview`} className="mt-4 aspect-video w-full rounded-lg bg-ink object-contain"><source src={project.video} type="video/mp4" />Your browser cannot play this video.</video><p className="mt-2 text-xs text-muted-foreground">Animated concept image · Not a client film</p></details>}
  </article>;
}