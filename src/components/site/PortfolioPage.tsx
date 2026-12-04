import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Layers3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { portfolioCategories, filterPortfolio, type PortfolioCategory } from "@/lib/portfolio";
import { ProjectCard } from "./ProjectCard";
import { SectionLabel } from "./SectionLabel";
import { Reveal } from "./Reveal";

export function PortfolioPage() {
  const [category, setCategory] = useState<PortfolioCategory>("All Work");
  const projects = filterPortfolio(category);
  return <>
    <section className="container-x pb-16 pt-10 sm:pb-20 sm:pt-16">
      <Reveal>
        <SectionLabel>MUCHERA ORIGIN / Portfolio</SectionLabel>
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8"><h1 className="text-display">Ideas, in visual form.</h1></div>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground lg:col-span-4">Explore design, print and motion directions from the studio. Concept work is clearly labelled; this collection will grow with commissioned projects and real production photography.</p>
        </div>
      </Reveal>
      <div className="sticky top-[4.5rem] z-20 -mx-4 mt-10 border-y border-line bg-paper/90 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Portfolio categories" className="flex min-w-0 gap-2 overflow-x-auto pb-1">
            {portfolioCategories.map(item => <Button key={item} variant={category === item ? "brand" : "brand-outline"} size="pill" aria-pressed={category === item} onClick={() => setCategory(item)} className="shrink-0">{item}</Button>)}
          </nav>
          <p role="status" aria-live="polite" className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground"><Layers3 className="h-3.5 w-3.5" />{projects.length} {projects.length === 1 ? "project" : "projects"}</p>
        </div>
      </div>
      <div className="portfolio-grid mt-9 grid gap-x-8 gap-y-12 md:grid-cols-2"><AnimatePresence mode="popLayout" initial={false}>{projects.length ? projects.map((project, i) => <Reveal key={project.slug} layout="position" delay={(i % 2) * 0.05} exit={{ opacity: 0, y: 14, scale: 0.985 }} transition={{ duration: 0.24 }}><ProjectCard project={project} /></Reveal>) : <Reveal key="empty-state" className="col-span-full" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}><div className="rounded-2xl border border-dashed border-line p-10 text-center"><h2 className="font-display text-2xl">Nothing in this category yet.</h2><p className="mt-2 text-sm text-muted-foreground">Choose another category to explore more work.</p><Button className="mt-5" variant="brand-outline" onClick={() => setCategory("All Work")}>View all work</Button></div></Reveal>}</AnimatePresence></div>
    </section>
    <section className="surface-dark section-y"><div className="container-x flex flex-col items-start justify-between gap-8 md:flex-row md:items-center"><div><SectionLabel dark>Start a project</SectionLabel><h2 className="mt-6 max-w-2xl font-display text-3xl sm:text-4xl">Your idea could be our next direction.</h2></div><Button asChild variant="brand-light" size="xl"><Link to="/contact">Start a Project <ArrowUpRight /></Link></Button></div></section>
  </>;
}
