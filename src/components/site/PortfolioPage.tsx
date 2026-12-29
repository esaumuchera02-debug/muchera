import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ExternalLink, Layers3, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { portfolioCategories, filterPortfolio, upworkReviews, type PortfolioCategory } from "@/lib/portfolio";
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
          <div className="lg:col-span-8"><h1 className="text-display">Stories, shaped in motion.</h1></div>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground lg:col-span-4">A selection of short-form edits, motion-led storytelling and independent creative work. Client commissions and personal projects are labelled separately.</p>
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
      <div className="portfolio-grid mt-9 grid gap-x-8 gap-y-12 md:grid-cols-2"><AnimatePresence mode="popLayout" initial={false}>{projects.length ? projects.map((project, i) => <Reveal key={project.slug} layout="position" delay={(i % 2) * 0.05} exit={{ opacity: 0, y: 14, scale: 0.985 }} transition={{ duration: 0.24 }}><ProjectCard project={project} /></Reveal>) : <Reveal key="empty-state" className="col-span-full"><div className="rounded-2xl border border-dashed border-line p-10 text-center"><h2 className="font-display text-2xl">Nothing in this category yet.</h2><Button className="mt-5" variant="brand-outline" onClick={() => setCategory("All Work")}>View all work</Button></div></Reveal>}</AnimatePresence></div>
    </section>
    <section className="surface-soft section-y">
      <div className="container-x">
        <SectionLabel>Client feedback / Upwork</SectionLabel>
        <h2 className="mt-5 font-display text-3xl sm:text-4xl">Feedback from collaborations.</h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Ratings and comments below are reproduced from the Upwork feedback details supplied for this portfolio.</p>
        <div className="mt-9 grid gap-6 md:grid-cols-2">
          {upworkReviews.map(review => <article key={review.title} className="rounded-xl border border-line bg-paper p-6">
            <div className="flex items-center justify-between gap-4"><span className="text-sm font-semibold">{review.title}</span><span className="inline-flex items-center gap-1 text-sm"><Star className="h-4 w-4 fill-current" />{review.rating.toFixed(1)} / 5</span></div>
            <p className="mt-3 text-xs text-muted-foreground">{review.period} · {review.earnings}</p>
            {review.quote && <blockquote className="mt-6 font-display text-xl leading-relaxed">“{review.quote}”</blockquote>}
            {review.response && <div className="mt-5 border-t border-line pt-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Freelancer response</p><p className="mt-2 text-sm leading-relaxed">{review.response}</p></div>}
            <p className="mt-5 text-xs text-muted-foreground">{review.skills.join(" · ")}</p>
          </article>)}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">Upwork client feedback · Shared with permission by the freelancer.</p>
      </div>
    </section>
    <section className="surface-dark section-y"><div className="container-x flex flex-col items-start justify-between gap-8 md:flex-row md:items-center"><div><SectionLabel dark>Start a project</SectionLabel><h2 className="mt-6 max-w-2xl font-display text-3xl sm:text-4xl">Your idea could be our next direction.</h2></div><Button asChild variant="brand-light" size="xl"><Link to="/contact">Start a Project <ArrowUpRight /></Link></Button></div></section>
  </>;
}
