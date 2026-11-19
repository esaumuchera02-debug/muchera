import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { portfolioProjects, type PortfolioProject } from "@/lib/portfolio";
import { contact } from "@/lib/site";
import { SectionLabel } from "./SectionLabel";
import { ProjectCard } from "./ProjectCard";
import { ServiceLink } from "./ServicePage";
import { serviceCatalog } from "@/lib/service-catalog";
import { serviceEditorial } from "@/lib/service-editorial";

const projectServiceSlugs = {
  Branding: ["brand-identity", "logo-design", "corporate-branding"],
  "Graphic Design": ["company-profiles", "brochures", "social-media-graphics"],
  Print: ["colour-printing", "brochures", "custom-printing"],
  Motion: ["youtube-editing", "b-roll-editing", "promotional-videos"],
} as const;

export function ProjectDetailPage({ project }: { project: PortfolioProject }) {
  const services = projectServiceSlugs[project.category].flatMap((slug) => serviceCatalog.filter((item) => item.slug === slug));
  const related = portfolioProjects.filter(item => item.slug !== project.slug).slice(0, 2);
  return <>
    <section className="container-x pb-12 pt-10 sm:pt-16">
      <Link to="/work" className="inline-flex items-center gap-2 text-sm text-service-accent"><ArrowLeft className="h-4 w-4" />All Work</Link>
      <div className="mt-8"><SectionLabel>{project.category} / Concept placeholder</SectionLabel><h1 className="mt-5 font-display text-4xl leading-tight sm:text-6xl">{project.title}</h1><p className="mt-5 max-w-xl leading-relaxed text-muted-foreground">{project.description}</p></div>
      <img src={project.image} alt={project.alt} width={1400} height={1000} fetchPriority="high" className="mt-10 aspect-[4/3] w-full rounded-lg object-cover sm:aspect-[16/9]" />
      <p className="mt-3 text-xs text-muted-foreground">Illustrative concept · Not a client project</p>
    </section>
    <section className="container-x grid gap-8 py-12 md:grid-cols-[1fr_2fr]"><h2 className="font-display text-2xl">Project overview</h2><p className="max-w-2xl leading-relaxed text-muted-foreground">{project.overview}</p></section>
    {project.video && <section className="surface-dark py-12"><div className="container-x"><SectionLabel dark>Motion concept</SectionLabel><h2 className="mt-4 font-display text-3xl">Preview</h2><video controls playsInline preload="metadata" poster={project.image} aria-label={`${project.title} concept preview`} className="mt-8 aspect-video w-full rounded-lg bg-ink object-contain"><source src={project.video} type="video/mp4" />Your browser cannot play this video.</video><p className="mt-3 text-sm text-silver">Animated concept image · Not a client film</p></div></section>}
    <section className="container-x py-12"><h2 className="font-display text-2xl">Project gallery</h2><div className="mt-8 grid gap-8 md:grid-cols-2">{project.gallery.map(item => <figure key={item.caption}><img src={item.image} alt={item.alt} width={1200} height={1000} loading="lazy" className="aspect-[6/5] w-full rounded-lg object-cover" /><figcaption className="mt-3 text-xs text-muted-foreground">{item.caption}</figcaption></figure>)}</div></section>
    <section className="surface-dark py-16"><div className="container-x"><SectionLabel dark>Proposed process</SectionLabel><h2 className="mt-5 font-display text-3xl">From direction to delivery.</h2><div className="mt-10 grid gap-8 md:grid-cols-3">{project.process.map((step, i) => <div key={step.title} className="border-t border-line-dark pt-6"><span className="text-sm text-silver">0{i + 1}</span><h3 className="mt-5 font-display text-xl">{step.title}</h3><p className="mt-4 text-sm leading-relaxed text-silver">{step.description}</p></div>)}</div></div></section>
    <section className="container-x grid gap-8 py-16 md:grid-cols-[1fr_2fr]"><div><h2 className="font-display text-2xl">Final deliverables</h2><p className="mt-3 text-sm text-muted-foreground">Proposed scope for this concept, not completed client deliverables.</p></div><ul>{project.deliverables.map(item => <li key={item} className="border-b border-line py-4 text-lg">{item}</li>)}</ul></section>
    <section className="container-x pb-12"><h2 className="font-display text-2xl">Related services</h2><ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3">{services.map((service) => <li key={service.slug}><ServiceLink service={service} className="inline-flex items-center gap-2 text-sm font-semibold hover:underline">{serviceEditorial[service.slug]?.[0] ?? service.name}<ArrowUpRight className="h-4 w-4 text-service-accent" /></ServiceLink></li>)}</ul></section>
    <section className="surface-soft py-14"><div className="container-x"><h2 className="font-display text-3xl">Related concepts</h2><div className="mt-8 grid gap-8 md:grid-cols-2">{related.map(item => <ProjectCard key={item.slug} project={item} />)}</div></div></section>
    <section className="container-x py-16"><SectionLabel>Start a project</SectionLabel><h2 className="mt-5 font-display text-3xl sm:text-4xl">A direction of your own.</h2><div className="mt-8 flex flex-wrap gap-3"><Button asChild variant="brand" size="xl"><Link to="/contact">Start a Project<ArrowUpRight /></Link></Button><Button asChild variant="brand-outline" size="xl"><a href={`${contact.whatsapp}?text=${encodeURIComponent(`Hi Muchera, I'd like to discuss a ${project.category.toLowerCase()} project, inspired by the ${project.title} concept.`)}`} target="_blank" rel="noreferrer">WhatsApp Muchera<ArrowUpRight /></a></Button></div></section>
  </>;
}