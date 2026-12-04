import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { portfolioCategories, filterPortfolio, type PortfolioCategory } from "@/lib/portfolio";
import { ProjectCard } from "./ProjectCard";
import { SectionLabel } from "./SectionLabel";

export function PortfolioPage() {
  const [category, setCategory] = useState<PortfolioCategory>("All Work");
  const projects = filterPortfolio(category);
  return <>
    <section className="portfolio-page container-x pb-14 pt-12 sm:pt-20">
      <SectionLabel>MUCHERA ORIGIN / Portfolio</SectionLabel>
      <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"><h1 className="font-display text-5xl leading-tight sm:text-6xl">Our Work.</h1><p className="max-w-md text-sm leading-relaxed text-muted-foreground">Design, print and motion directions. Selected work will be updated with real client and print-production photographs. The concepts below are illustrative, not completed client commissions.</p></div>
      <nav aria-label="Portfolio categories" className="mt-10 flex flex-wrap gap-2">{portfolioCategories.map(item => <Button key={item} variant={category === item ? "brand" : "brand-outline"} size="pill" aria-pressed={category === item} onClick={() => setCategory(item)} className={category === item ? "service-action" : ""}>{item}</Button>)}</nav>
      <p role="status" aria-live="polite" className="mt-5 text-xs text-muted-foreground">{projects.length} {projects.length === 1 ? "project" : "projects"} · {category}</p>
      <div className="portfolio-grid mt-8 grid gap-x-8 gap-y-12 md:grid-cols-2">{projects.map(project => <ProjectCard key={project.slug} project={project} />)}</div>
    </section>
    <section className="surface-dark py-16 sm:py-24"><div className="container-x flex flex-col items-start justify-between gap-8 md:flex-row md:items-center"><div><SectionLabel dark>Start a project</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">Your idea. Our next direction.</h2></div><Button asChild variant="brand-light" size="xl"><Link to="/contact">Start a Project<ArrowUpRight /></Link></Button></div></section>
  </>;
}