import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, ExternalLink, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { portfolioProjects, type PortfolioProject } from "@/lib/portfolio";
import { contact } from "@/lib/site";
import { SectionLabel } from "./SectionLabel";
import { ProjectCard } from "./ProjectCard";

const servicePaths = { Motion: "/services/motion", Design: "/services/design", Print: "/services/printing" } as const;

export function ProjectDetailPage({ project }: { project: PortfolioProject }) {
  const related = portfolioProjects.filter(item => item.slug !== project.slug).slice(0, 2);
  return <>
    <section className="container-x pb-12 pt-10 sm:pt-16">
      <Link to="/work" className="inline-flex items-center gap-2 text-sm text-service-accent"><ArrowLeft className="h-4 w-4" />All Work</Link>
      <div className="mt-8"><SectionLabel>{project.category} / {project.serviceType}{project.period ? ` / ${project.period}` : " / Independent work"}</SectionLabel><h1 className="mt-5 font-display text-4xl leading-tight sm:text-6xl">{project.title}</h1><p className="mt-5 max-w-xl leading-relaxed text-muted-foreground">{project.description}</p>
        {project.rating && <p className="mt-4 inline-flex items-center gap-2 text-sm"><Star className="h-4 w-4 fill-current" />{project.rating.toFixed(1)} / 5 Upwork rating</p>}
        {project.earnings && <p className="mt-2 text-sm text-muted-foreground">{project.earnings}</p>}
      </div>
      {project.video ? <video controls playsInline preload="metadata" poster={project.image || undefined} className="mt-10 max-h-[720px] w-full rounded-lg bg-black object-contain" aria-label={`Project video: ${project.title}`}><source src={project.video} />Your browser does not support embedded video.</video> : <img src={project.image} alt={project.alt} width={1400} height={1000} fetchPriority="high" className="mt-10 aspect-[4/3] w-full rounded-lg object-cover sm:aspect-[16/9]" />}
      <p className="mt-3 text-xs text-muted-foreground">{project.category === "Personal Projects" ? "Self-initiated personal project" : "Client project"}</p>
    </section>
    <section className="container-x grid gap-8 py-12 md:grid-cols-[1fr_2fr]"><h2 className="font-display text-2xl">Project overview</h2><p className="max-w-2xl leading-relaxed text-muted-foreground">{project.overview}</p></section>
    {project.review && <section className="surface-dark py-14"><div className="container-x max-w-4xl"><SectionLabel dark>Client feedback / Upwork</SectionLabel><p className="mt-6 inline-flex items-center gap-2 text-sm"><Star className="h-4 w-4 fill-current" />{project.rating?.toFixed(1)} / 5</p><blockquote className="mt-5 font-display text-2xl leading-relaxed sm:text-3xl">“{project.review}”</blockquote><p className="mt-5 text-xs text-silver">Upwork client review · {project.period}</p></div></section>}
    <section className="container-x py-12"><h2 className="font-display text-2xl">The creative approach</h2><div className="mt-10 grid gap-8 md:grid-cols-3">{project.process.map((step, i) => <div key={step.title} className="border-t border-line pt-6"><span className="text-sm text-muted-foreground">0{i + 1}</span><h3 className="mt-5 font-display text-xl">{step.title}</h3><p className="mt-4 text-sm leading-relaxed text-muted-foreground">{step.description}</p></div>)}</div></section>
    <section className="container-x grid gap-8 py-12 md:grid-cols-[1fr_2fr]"><h2 className="font-display text-2xl">Skills & deliverables</h2><ul>{project.deliverables.map(item => <li key={item} className="border-b border-line py-4 text-lg">{item}</li>)}</ul></section>
    {project.upworkUrl && <section className="container-x pb-12"><a href={project.upworkUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-service-accent hover:underline">View project on Upwork <ExternalLink className="h-4 w-4" /></a></section>}
    <section className="surface-soft py-14"><div className="container-x"><h2 className="font-display text-3xl">More work</h2><div className="mt-8 grid gap-8 md:grid-cols-2">{related.map(item => <ProjectCard key={item.slug} project={item} />)}</div></div></section>
    <section className="container-x py-16"><SectionLabel>Start a similar project</SectionLabel><h2 className="mt-5 font-display text-3xl sm:text-4xl">Like this direction? Let’s make it yours.</h2><div className="mt-8 flex flex-wrap gap-3"><Button asChild variant="brand" size="xl"><a href={servicePaths[project.serviceType]}>Order something like this<ArrowUpRight /></a></Button><Button asChild variant="brand-outline" size="xl"><a href={`${contact.whatsapp}?text=${encodeURIComponent(`Hi Muchera, I'd like to discuss a ${project.serviceType.toLowerCase()} project inspired by ${project.title}.`)}`} target="_blank" rel="noreferrer">WhatsApp Muchera<ArrowUpRight /></a></Button></div></section>
  </>;
}
