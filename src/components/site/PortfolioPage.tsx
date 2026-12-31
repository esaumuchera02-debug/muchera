import { PRIVATE_LINK_REFRESH_MS, PRIVATE_LINK_TTL_SECONDS } from "@/lib/private-links";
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

export function PortfolioPage() {
  const [category, setCategory] = useState<PortfolioCategory>("All Work");
  const [service, setService] = useState<PortfolioService>("All Services");
  const reduceMotion = useReducedMotion();
  const remoteProjects = useQuery({
    queryKey: ["public-portfolio-projects"],
    queryFn: async () => {
      const client = supabase as unknown as { from: (table: string) => any };
      const { data, error } = await client.from("portfolio_projects").select("*").eq("is_published", true).order("sort_order", { ascending: true });
      if (error) throw error;
      return await Promise.all(((data ?? []) as Array<Record<string, any>>).map(async (row): Promise<Record<string, any>> => {
        const imagePath = typeof row["image_url"] === "string" ? row["image_url"] : null;
        const videoPath = typeof row["video_url"] === "string" ? row["video_url"] : null;
        const [imageResult, videoResult] = await Promise.all([
          imagePath ? supabase.storage.from("portfolio-media").createSignedUrl(imagePath, PRIVATE_LINK_TTL_SECONDS) : Promise.resolve({ data: null }),
          videoPath ? supabase.storage.from("portfolio-media").createSignedUrl(videoPath, PRIVATE_LINK_TTL_SECONDS) : Promise.resolve({ data: null }),
        ]);
        return {
          ...row,
          image_url: imageResult.data?.signedUrl ?? null,
          video_url: videoResult.data?.signedUrl ?? null,
        };
      }));
    },
    staleTime: 60_000,
    refetchInterval: PRIVATE_LINK_REFRESH_MS,
  });
  const allProjects = useMemo(() => {
    const rows = remoteProjects.data ?? [];
    if (!rows.length) return portfolioProjects;

    // Normalize titles so records with different slugs, punctuation or spacing
    // cannot create duplicate cards for the same piece of work.
    const titleKey = (value: unknown) => String(value ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ");

    const seenTitles = new Set<string>();
    const seenSlugs = new Set<string>();
    const mapped = rows.flatMap(row => {
      const fallback = portfolioProjects.find(project => project.slug === row["slug"]);
      const title = String(row["title"] ?? fallback?.title ?? "").trim();
      const key = titleKey(title);
      const slug = String(row["slug"] ?? "").trim();
      const image = row["image_url"] || fallback?.image || "";
      const video = row["video_url"] || undefined;

      // Do not render incomplete database entries as blank portfolio cards.
      if (!title || (!image && !video) || !key || seenTitles.has(key) || (slug && seenSlugs.has(slug))) return [];
      seenTitles.add(key);
      if (slug) seenSlugs.add(slug);

      const rawCategory = row["category"];
      const projectCategory = rawCategory === "Personal Projects" ? "Personal Projects" : "Client Work";
      const rawService = row["service_type"] ?? fallback?.serviceType ?? "Motion";
      const serviceType = rawService === "Design" || rawService === "Print" ? rawService : "Motion";
      return [{
        ...fallback,
        slug: slug || fallback?.slug || key.replace(/\s+/g, "-"),
        title, category: projectCategory, serviceType,
        description: row["description"] || fallback?.description || "",
        overview: row["overview"] || row["description"] || fallback?.overview || "",
        image, alt: row["alt"] || title, video,
        period: row["period"] || fallback?.period || undefined,
        earnings: row["earnings"] || fallback?.earnings || undefined,
        rating: row["rating"] == null ? fallback?.rating : Number(row["rating"]),
        review: row["review"] || fallback?.review,
        freelancerResponse: row["freelancer_response"] || undefined,
        gallery: fallback?.gallery ?? [], process: fallback?.process ?? [],
        deliverables: fallback?.deliverables ?? [], placeholder: false,
      } as PortfolioProject];
    });

    // Keep local case studies only when the database has not already published
    // the same work under another slug.
    const localOnly = portfolioProjects.filter(project => {
      const key = titleKey(project.title);
      if (seenTitles.has(key) || seenSlugs.has(project.slug)) return false;
      seenTitles.add(key);
      seenSlugs.add(project.slug);
      return true;
    });
    return [...mapped, ...localOnly];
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

    <section aria-labelledby="brand-collaborations-heading" className="section-y border-y border-line">
      <div className="container-x">
        <Reveal>
          <SectionLabel>Selected collaborations / Trust</SectionLabel>
          <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 id="brand-collaborations-heading" className="max-w-2xl font-display text-3xl sm:text-4xl">Brands we have worked with.</h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">A few of the teams and organisations whose stories we have helped bring to life.</p>
          </div>
        </Reveal>
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { name: "Alfajiri Street Kids", initials: "ASK" },
            { name: "Wild Amor Safaris", initials: "WAS" },
            { name: "Geo Habari", initials: "GH" },
          ].map((brand, index) => (
            <motion.article
              key={brand.name}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              {...(!reduceMotion ? {
                whileInView: { opacity: 1, y: 0 },
                whileHover: { y: -4 },
              } : {})}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.45, delay: reduceMotion ? 0 : index * 0.1 }}
              className="group relative flex min-h-36 flex-col justify-between overflow-hidden rounded-2xl border border-line bg-paper p-5 transition-colors hover:bg-muted/40 sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-display text-2xl tracking-tight text-foreground">{brand.initials}</span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Collaboration 0{index + 1}</span>
              </div>
              <div>
                <h3 className="font-display text-lg">{brand.name}</h3>
                <motion.div
                  aria-hidden="true"
                  className="mt-3 h-px origin-left bg-foreground/70"
                  initial={{ scaleX: reduceMotion ? 1 : 0.35 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: reduceMotion ? 0 : index * 0.1 + 0.2 }}
                />
              </div>
            </motion.article>
          ))}
        </div>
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
