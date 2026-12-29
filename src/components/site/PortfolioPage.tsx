import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ExternalLink, Layers3, Star, Clapperboard, Palette, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { portfolioCategories, portfolioProjects, portfolioServices, upworkReviews, type PortfolioCategory, type PortfolioProject, type PortfolioService } from "@/lib/portfolio";
import { ProjectCard } from "./ProjectCard";
import { SectionLabel } from "./SectionLabel";
import { Reveal } from "./Reveal";

const serviceLinks = {
  Motion: "/services/motion",
  Design: "/services/design",
  Print: "/services/printing",
} as const;

export function PortfolioPage() {\n  const reduceMotion = useReducedMotion();
  const [category, setCategory] = useState<PortfolioCategory>("All Work");
  const [service, setService] = useState<PortfolioService>("All Services");
  const remoteProjects = useQuery({
    queryKey: ["public-portfolio-projects"],
    queryFn: async () => {
      const client = supabase as unknown as { from: (table: string) => any };
      const { data, error } = await client.from("portfolio_projects").select("*").eq("is_published", true).order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Array<Record<string, any>>;
    },
    staleTime: 60_000,
  });
  const allProjects = useMemo(() => {
    const rows = remoteProjects.data ?? [];
    if (!rows.length) return portfolioProjects;
    const mapped = rows.map(row => {
      const fallback = portfolioProjects.find(project => project.slug === row["slug"]);
      const rawCategory = row["category"];
      const projectCategory = rawCategory === "Personal Projects" ? "Personal Projects" : "Client Work";
      const rawService = row["service_type"] ?? fallback?.serviceType ?? "Motion";
      const serviceType = rawService === "Design" || rawService === "Print" ? rawService : "Motion";
      const image = row["image_url"] || fallback?.image || "";
      const video = row["video_url"] || undefined;
      return {
        ...fallback,
        slug: row["slug"], title: row["title"], category: projectCategory, serviceType,
        description: row["description"], overview: row["overview"] || row["description"],
        image, alt: row["alt"] || row["title"],
        video, period: row["period"] || undefined,
        earnings: row["earnings"] || undefined,
        rating: row["rating"] == null ? fallback?.rating : Number(row["rating"]),
        review: row["review"] || fallback?.review, freelancerResponse: row["freelancer_response"] || undefined,
        gallery: fallback?.gallery ?? [], process: fallback?.process ?? [],
        deliverables: fallback?.deliverables ?? [], placeholder: false,
      } as PortfolioProject;
    }).filter(project => Boolean(project.image || project.video));

    // Ignore duplicate records (including duplicate titles with different slugs) and
    // never render an empty Motion card that has no attached image or video.
    const seen = new Set<string>();
    const uniqueMapped = mapped.filter(project => {
      const identity = project.title.trim().toLowerCase().replace(/\\s+/g, " ");
      if (seen.has(identity)) return false;
      seen.add(identity);
      return true;
    });
    const remoteSlugs = new Set(uniqueMapped.map(project => project.slug));
    return [...uniqueMapped, ...portfolioProjects.filter(project =>
      !remoteSlugs.has(project.slug) && Boolean(project.image || project.video)
    )];
  }, [remoteProjects.data]);

  const projects = allProjects.filter(project =>
    (category === "All Work" || project.category === category) &&
    (service === "All Services" || project.serviceType === service)
  );
  const clientProjectCount = allProjects.filter(project => project.category === "Client Work").length;
  const showreel = allProjects.find(project => project.video);
  const filters = [
    { label: "All Services", value: "All Services" as const, icon: Layers3 },
    { label: "Motion", value: "Motion" as const, icon: Clapperboard },
    { label: "Design", value: "Design" as const, icon: Palette },
    { label: "Print", value: "Print" as const, icon: Printer },
  ];

  return <>
    <section className="container-x pb-16 pt-10 sm:pb-20 sm:pt-16">
      <Reveal>
        <SectionLabel>MUCHERA ORIGIN / Portfolio</SectionLabel>
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8"><h1 className="text-display">Ideas, made tangible.</h1></div>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground lg:col-span-4">A creative studio portfolio spanning motion, graphic design and print. Client commissions and independent projects are labelled separately.</p>
        </div>
      </Reveal>

      <Reveal className="mt-10">
        <div className="overflow-hidden rounded-2xl border border-line bg-paper/70 px-5 py-7 sm:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <SectionLabel>Selected collaborations</SectionLabel>
              <h2 className="mt-3 font-display text-2xl sm:text-3xl">Brands we've worked with.</h2>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">A few of the organisations and businesses we've had the opportunity to work with.</p>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { name: "Alfajiri Street Kids", mark: "ASK" },
              { name: "Wild Amor Safaris", mark: "WAS" },
              { name: "Geo Habari", mark: "GH" },
            ].map((brand, index) => <motion.div
              key={brand.name}
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: reduceMotion ? 0 : 0.55, delay: reduceMotion ? 0 : index * 0.12 }}
              whileHover={reduceMotion ? undefined : { y: -4, scale: 1.015 }}
              className="group relative flex min-h-24 items-center gap-4 overflow-hidden rounded-xl border border-line bg-paper px-5 py-5 transition-colors hover:border-ink/30"
            >
              <span className="font-display text-xl font-semibold tracking-tight text-muted-foreground transition-colors group-hover:text-foreground">{brand.mark}</span>
              <span className="h-8 w-px bg-line" aria-hidden="true" />
              <span className="font-display text-base font-semibold tracking-tight">{brand.name}</span>
              <motion.span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-foreground/70"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.25 + index * 0.12 }}
              />
            </motion.div>)}
          </div>
        </div>
      </Reveal>

      {showreel?.video && <Reveal className="mt-10">
        <div className="grid gap-5 overflow-hidden rounded-2xl border border-line bg-ink p-3 text-paper md:grid-cols-[1.1fr_1fr] md:items-center md:p-5">
          <video controls playsInline preload="metadata" poster={showreel.image || undefined} className="max-h-[520px] w-full rounded-xl bg-black object-contain" aria-label={`Portfolio highlight: ${showreel.title}`}>
            <source src={showreel.video} />
            Your browser does not support embedded video.
          </video>
          <div className="px-2 py-4 md:px-5">
            <SectionLabel dark>Selected motion / Watch</SectionLabel>
            <h2 className="mt-5 font-display text-3xl sm:text-4xl">A closer look at the work.</h2>
            <p className="mt-4 text-sm leading-relaxed text-silver">Play a selected project preview, then explore the full collection below.</p>
            <p className="mt-5 text-xs text-silver">{showreel.title}</p>
          </div>
        </div>
      </Reveal>}

      <div className="sticky top-[4.5rem] z-20 -mx-4 mt-10 border-y border-line bg-paper/90 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:px-5">
        <div className="space-y-3">
          <nav aria-label="Filter by service" className="flex gap-2 overflow-x-auto pb-1">
            {filters.map(({ label, value, icon: Icon }) => <Button key={value} variant={service === value ? "brand" : "brand-outline"} size="pill" aria-pressed={service === value} onClick={() => setService(value)} className="shrink-0"><Icon className="mr-1.5 h-3.5 w-3.5" />{label}</Button>)}
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Filter by project type" className="flex gap-2 overflow-x-auto pb-1">
              {portfolioCategories.map(item => <Button key={item} variant={category === item ? "brand" : "brand-outline"} size="pill" aria-pressed={category === item} onClick={() => setCategory(item)} className="shrink-0">{item}</Button>)}
            </nav>
            <p role="status" aria-live="polite" className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground"><Layers3 className="h-3.5 w-3.5" />{projects.length} {projects.length === 1 ? "project" : "projects"}</p>
          </div>
        </div>
      </div>

      <div className="portfolio-grid mt-9 grid gap-x-8 gap-y-12 md:grid-cols-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {projects.length ? projects.map((project, i) => <Reveal key={project.slug} layout="position" delay={(i % 2) * 0.05} exit={{ opacity: 0, y: 14, scale: 0.985 }} transition={{ duration: 0.24 }}><ProjectCard project={project} /></Reveal>) : <Reveal key="empty-state" className="col-span-full"><div className="rounded-2xl border border-dashed border-line p-10 text-center"><h2 className="font-display text-2xl">No {service === "All Services" ? "projects" : service.toLowerCase() + " samples"} published here yet.</h2><p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">We're building this part of the collection. You can still explore the service or request a piece in this style.</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Button asChild variant="brand"><a href={service === "All Services" ? "/services" : serviceLinks[service]}>Explore services</a></Button><Button variant="brand-outline" onClick={() => { setService("All Services"); setCategory("All Work"); }}>View all work</Button></div></div></Reveal>}
        </AnimatePresence>
      </div>
    </section>

    <section className="surface-soft section-y">
      <div className="container-x">
        <SectionLabel>How we work / A clear creative process</SectionLabel>
        <h2 className="mt-5 font-display text-3xl sm:text-4xl">From first thought to final file.</h2>
        <div className="mt-9 grid gap-6 md:grid-cols-4">
          {[
            ["01", "Brief", "Tell us what you need, who it is for and where it will be used."],
            ["02", "Direction", "We confirm the scope, deliverables, timing and quote before work begins."],
            ["03", "Create & review", "We share the draft or proof, gather your feedback and refine the work."],
            ["04", "Final delivery", "Receive the approved files or printed pieces in the agreed formats."],
          ].map(([number, title, description]) => <article key={number} className="border-t border-line pt-5"><p className="text-xs text-muted-foreground">{number}</p><h3 className="mt-4 font-display text-xl">{title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p></article>)}
        </div>
      </div>
    </section>

    <section className="surface-soft section-y">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <SectionLabel>Client feedback / Upwork</SectionLabel>
            <h2 className="mt-5 font-display text-3xl sm:text-4xl">Good work. Real collaborations.</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">The feedback shared by clients after completed projects, displayed together instead of being hidden across separate case studies.</p>
          </div>
          <a href="https://www.upwork.com/freelancers/~01693ddf17d4f92d84" target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-service-accent hover:underline">View Upwork profile <ExternalLink className="h-4 w-4" /></a>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-paper p-5"><p className="text-xs uppercase tracking-wider text-muted-foreground">Reviews shown</p><p className="mt-2 font-display text-3xl">{upworkReviews.length}</p></div>
          <div className="rounded-xl border border-line bg-paper p-5"><p className="text-xs uppercase tracking-wider text-muted-foreground">Average rating</p><p className="mt-2 inline-flex items-center gap-2 font-display text-3xl">{(upworkReviews.reduce((sum, review) => sum + review.rating, 0) / upworkReviews.length).toFixed(1)} <Star className="h-5 w-5 fill-current" /></p></div>
          <div className="rounded-xl border border-line bg-paper p-5"><p className="text-xs uppercase tracking-wider text-muted-foreground">Client projects</p><p className="mt-2 font-display text-3xl">{clientProjectCount}</p></div>
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {upworkReviews.map((review, index) => <article key={review.title} className="group rounded-2xl border border-line bg-paper p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Client review 0{index + 1}</p><h3 className="mt-2 font-display text-xl leading-snug">{review.title}</h3></div>
              <div className="shrink-0 rounded-full bg-muted/60 px-3 py-2 text-sm font-semibold">{review.rating.toFixed(1)} <span className="text-amber-500">★</span></div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{review.period} <span aria-hidden="true">·</span> {review.earnings}</p>
            <div className="mt-5 flex gap-1 text-amber-500" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, star) => <Star key={star} className={`h-4 w-4 ${star < review.rating ? "fill-current" : "opacity-25"}`} />)}</div>
            {review.quote ? <blockquote className="mt-5 whitespace-pre-line font-display text-lg leading-relaxed">“{review.quote}”</blockquote> : <p className="mt-5 text-sm italic text-muted-foreground">The client left a 5-star rating without a written comment.</p>}
            {review.response && <div className="mt-6 rounded-xl bg-muted/50 p-4"><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Esau’s response</p><p className="mt-2 text-sm leading-relaxed">{review.response}</p></div>}
            <div className="mt-6 border-t border-line pt-4"><p className="text-xs leading-relaxed text-muted-foreground">{review.skills.join(" · ")}</p></div>
          </article>)}
        </div>
        <p className="mt-5 text-xs text-muted-foreground">Feedback and ratings are reproduced from the Upwork details supplied for this portfolio. No written comment is invented where none was provided.</p>
      </div>
    </section>
    <section className="surface-dark section-y"><div className="container-x flex flex-col items-start justify-between gap-8 md:flex-row md:items-center"><div><SectionLabel dark>Start a project</SectionLabel><h2 className="mt-6 max-w-2xl font-display text-3xl sm:text-4xl">Your idea could be our next direction.</h2></div><Button asChild variant="brand-light" size="xl"><Link to="/contact">Start a Project <ArrowUpRight /></Link></Button></div></section>
  </>;
}
