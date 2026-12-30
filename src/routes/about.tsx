import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
import { ArrowUpRight, MessageCircle, Sparkles } from "lucide-react";
import { contact } from "@/lib/site";

const description = "MUCHERA ORIGIN is a Nairobi creative studio offering graphic design, professional printing and video editing under one roof.";

const studios = [
  { n: "01", name: "Design Studio", to: "/services/design", text: "Logos, brand identities, flyers, menus, company profiles and social media graphics shaped around your audience.", tag: "Identity & design" },
  { n: "02", name: "Print Studio", to: "/services/printing", text: "Business cards, flyers, posters, documents, bulk printing and finishing with clear rates and turnaround options.", tag: "Print & production" },
  { n: "03", name: "Motion Studio", to: "/services/motion", text: "Reels, TikTok, YouTube and promotional edits that turn raw footage into platform-ready stories.", tag: "Video & motion" },
] as const;

const principles = [
  ["One studio, start to finish", "Design your artwork, print it and promote it on video without coordinating several suppliers."],
  ["Clear before we begin", "We confirm the scope, price and turnaround before work starts. No unclear assumptions."],
  ["Built around your brief", "Every project starts with what you need to achieve, not a one-size-fits-all package."],
] as const;

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead("/about", "About MUCHERA ORIGIN | Creative Studio in Nairobi", description),
    scripts: schemaScript(breadcrumbs({ name: "About", path: "/about" })),
  }),
  component: AboutPage,
});

function AboutPage() {
  return <>
    <section className="container-x section-y">
      <Reveal>
        <SectionLabel>About / MUCHERA ORIGIN</SectionLabel>
        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
          <h1 className="text-display max-w-5xl lg:col-span-8">Creativity, made useful.</h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground lg:col-span-4">We turn ideas into visual experiences. MUCHERA ORIGIN is an independent creative studio in {contact.location}, bringing design, print and motion together under one roof.</p>
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild variant="brand" size="xl"><Link to="/start-project">Start a project <ArrowUpRight /></Link></Button>
          <Button asChild variant="brand-outline" size="xl"><Link to="/work">Explore our work</Link></Button>
        </div>
      </Reveal>
    </section>

    <section className="container-x pb-16 sm:pb-20" aria-labelledby="about-founder">
      <div className="grid gap-6 rounded-2xl border border-line bg-paper-2 p-6 sm:grid-cols-[minmax(0,18rem)_1fr] sm:items-center sm:gap-10 sm:p-9">
        <img
          src="/muchera-modani.webp"
          alt="Muchera Modani, Founder and Owner of MUCHERA ORIGIN"
          width={480}
          height={600}
          loading="lazy"
          decoding="async"
          className="aspect-[4/5] w-full max-w-xs rounded-xl object-cover object-center"
        />
        <div>
          <SectionLabel>The person behind the studio</SectionLabel>
          <h2 id="about-founder" className="mt-4 font-display text-3xl sm:text-4xl">Muchera Modani</h2>
          <p className="mt-2 text-sm font-semibold tracking-wide text-muted-foreground">Founder &amp; Owner, MUCHERA ORIGIN</p>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">MUCHERA ORIGIN is an independently founded creative studio, bringing design, professional printing and video production together in Nairobi.</p>
        </div>
      </div>
    </section>

    <section className="surface-dark section-y">
      <div className="container-x grid gap-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-4"><SectionLabel dark>What brings it together</SectionLabel><h2 className="mt-6 font-display text-3xl leading-tight sm:text-4xl">Three disciplines. One creative standard.</h2></Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
          {studios.map((studio, i) => <Reveal key={studio.name} delay={i * 0.08}><Link to={studio.to} className="group flex h-full flex-col rounded-2xl border border-paper/15 bg-paper/[0.03] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-paper/40 hover:bg-paper/[0.07]">
            <span className="text-eyebrow text-silver">{studio.n} / {studio.tag}</span><h3 className="mt-8 font-display text-2xl">{studio.name}</h3><p className="mt-4 flex-1 text-sm leading-relaxed text-paper/70">{studio.text}</p><span className="mt-8 inline-flex items-center gap-2 text-sm font-medium">Explore studio <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
          </Link></Reveal>)}
        </div>
      </div>
    </section>

    <section className="container-x section-y">
      <Reveal><SectionLabel>Our approach</SectionLabel><h2 className="mt-6 max-w-3xl font-display text-3xl sm:text-5xl">Good creative work should feel clear at every step.</h2></Reveal>
      <div className="mt-12 grid gap-8 md:grid-cols-3">
        {principles.map(([title, text], i) => <Reveal key={title} delay={i * 0.08} className="border-t border-line pt-6"><span className="text-eyebrow text-muted-foreground">0{i + 1}</span><h3 className="mt-5 font-display text-2xl">{title}</h3><p className="mt-3 leading-relaxed text-muted-foreground">{text}</p></Reveal>)}
      </div>
      <div className="mt-14 flex flex-col gap-5 rounded-2xl border border-line bg-paper-2 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"><div><div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4" />Have something in mind?</div><p className="mt-2 text-sm text-muted-foreground">Tell us what you want to create and we'll help shape the next step.</p></div><Button asChild variant="brand" size="xl"><Link to="/start-project"><MessageCircle />Start a project</Link></Button></div>
    </section>
  </>;
}
