import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
import { ArrowUpRight, Clock3, MapPin, MessageCircle } from "lucide-react";
import { contact } from "@/lib/site";

const description = "Meet Muchera Modani, founder of MUCHERA ORIGIN — an independent Nairobi creative studio bringing graphic design, professional printing and video production together.";

const studios = [
  { n: "01", name: "Design Studio", to: "/services/design", text: "Brand identities, flyers, menus, company profiles and social graphics made with clarity and purpose.", tag: "Identity & visual design" },
  { n: "02", name: "Print Studio", to: "/services/printing", text: "Professional document, business and large-format printing, with finishing and clear production guidance.", tag: "Print & production" },
  { n: "03", name: "Motion Studio", to: "/services/motion", text: "Reels, TikTok, YouTube and promotional edits shaped into focused, platform-ready stories.", tag: "Video & motion" },
] as const;

const principles = [
  ["One studio, start to finish", "Bring design, print and motion together without having to coordinate several creative suppliers."],
  ["Clear before we begin", "We agree on the scope, price and turnaround before work starts. No unclear assumptions."],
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
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-7">
          <SectionLabel>About / MUCHERA ORIGIN</SectionLabel>
          <h1 className="mt-7 max-w-4xl text-display">Creativity, made useful.</h1>
          <p className="mt-7 max-w-2xl text-lg leading-relaxed text-muted-foreground">We turn ideas into visual experiences. MUCHERA ORIGIN is an independent creative studio in {contact.location}, bringing design, professional printing and motion together under one roof.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild variant="brand" size="xl"><Link to="/start-project">Start a project <ArrowUpRight /></Link></Button>
            <Button asChild variant="brand-outline" size="xl"><Link to="/work">Explore our work</Link></Button>
          </div>
          <div className="mt-10 border-t border-line pt-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">The person behind the studio</p>
            <p className="mt-2 font-display text-2xl">Muchera Modani</p>
            <p className="mt-1 text-sm text-muted-foreground">Founder &amp; Owner, MUCHERA ORIGIN</p>
          </div>
        </Reveal>
        <Reveal className="lg:col-span-5" delay={0.12}>
          <figure className="relative mx-auto w-full max-w-md lg:ml-auto">
            <img src="/muchera-modani.webp" alt="Muchera Modani, Founder and Owner of MUCHERA ORIGIN" width={480} height={600} fetchPriority="high" decoding="async" className="aspect-[4/5] w-full rounded-2xl object-cover object-center" />
            <figcaption className="absolute bottom-4 left-4 rounded-lg border border-white/20 bg-black/70 px-4 py-3 text-white backdrop-blur-sm">
              <span className="block text-sm font-semibold">Muchera Modani</span>
              <span className="mt-0.5 block text-[11px] tracking-wide text-white/70">FOUNDER &amp; OWNER</span>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>

    <section className="container-x pb-16 sm:pb-20" aria-label="Studio information">
      <div className="grid gap-5 border-y border-line py-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        <div className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><div><p className="text-xs uppercase tracking-wider text-muted-foreground">Find the studio</p><p className="mt-1 text-sm font-medium">{contact.location}</p></div></div>
        <div className="flex items-start gap-3"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><div><p className="text-xs uppercase tracking-wider text-muted-foreground">Opening hours</p><p className="mt-1 text-sm font-medium">Mon–Sat, 8am–5pm</p><p className="text-xs text-muted-foreground">Sunday: Closed</p></div></div>
        <div><p className="text-xs uppercase tracking-wider text-muted-foreground">What we do</p><p className="mt-1 text-sm font-medium">Design · Print · Motion</p></div>
        <div><p className="text-xs uppercase tracking-wider text-muted-foreground">Freelance profile</p><a href="https://www.upwork.com/freelancers/~01693ddf17d4f92d84" target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-medium underline decoration-line underline-offset-4 transition-colors hover:text-muted-foreground">Find us on Upwork <ArrowUpRight className="h-3.5 w-3.5" /></a></div>
      </div>
    </section>

    <section className="surface-dark section-y" aria-labelledby="studio-disciplines">
      <div className="container-x">
        <Reveal>
          <SectionLabel dark>What brings it together</SectionLabel>
          <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2 id="studio-disciplines" className="font-display text-3xl leading-tight sm:text-5xl lg:col-span-7">Three disciplines. One creative standard.</h2>
            <p className="max-w-xl text-sm leading-relaxed text-paper/65 lg:col-span-5 lg:justify-self-end">A connected set of creative services, built to help people and businesses communicate, produce and show up with confidence.</p>
          </div>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {studios.map((studio, i) => <Reveal key={studio.name} delay={i * 0.08}>
            <Link to={studio.to} className="group flex min-h-[19rem] h-full flex-col rounded-xl border border-paper/15 bg-paper/[0.035] p-6 transition-all duration-300 motion-safe:hover:-translate-y-1 motion-safe:active:scale-[0.99] hover:border-paper/40 hover:bg-paper/[0.075] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper/70">
              <div className="flex items-center justify-between"><span className="text-xs tracking-[0.16em] text-paper/55">{studio.n} / 03</span><ArrowUpRight className="h-5 w-5 text-paper/55 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-paper" /></div>
              <div className="mt-auto pt-16"><span className="text-[10px] font-semibold uppercase tracking-[0.17em] text-paper/50">{studio.tag}</span><h3 className="mt-3 font-display text-2xl sm:text-3xl">{studio.name}</h3><p className="mt-4 max-w-sm text-sm leading-relaxed text-paper/65">{studio.text}</p><span className="mt-7 inline-flex text-xs font-semibold uppercase tracking-wider text-paper/90">Explore studio</span></div>
            </Link>
          </Reveal>)}
        </div>
      </div>
    </section>

    <section className="container-x section-y" aria-labelledby="our-approach">
      <Reveal><SectionLabel>Our approach</SectionLabel><h2 id="our-approach" className="mt-6 max-w-3xl font-display text-3xl leading-tight sm:text-5xl">Good creative work should feel clear at every step.</h2></Reveal>
      <div className="mt-12 max-w-5xl">
        {principles.map(([title, text], i) => <Reveal key={title} delay={i * 0.07}>
          <div className="grid gap-3 border-t border-line py-7 sm:grid-cols-[5rem_1fr] sm:gap-8 sm:py-9">
            <span className="font-display text-2xl text-muted-foreground/65">0{i + 1}</span>
            <div><h3 className="font-display text-2xl sm:text-3xl">{title}</h3><p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">{text}</p></div>
          </div>
        </Reveal>)}
      </div>
    </section>

    <section className="container-x pb-16 sm:pb-20">
      <Reveal>
        <div className="surface-dark flex flex-col gap-7 rounded-2xl px-6 py-9 text-paper sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-11">
          <div className="max-w-xl"><SectionLabel dark>Have something in mind?</SectionLabel><h2 className="mt-4 font-display text-3xl sm:text-4xl">Let's make something meaningful.</h2><p className="mt-3 text-sm leading-relaxed text-paper/65">Tell us what you're working on. We'll help you shape the next step.</p></div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="brand" size="xl"><Link to="/start-project">Start a project <ArrowUpRight /></Link></Button>
            <Button asChild variant="brand-outline" size="xl"><a href={contact.whatsapp} target="_blank" rel="noreferrer"><MessageCircle />Chat on WhatsApp</a></Button>
          </div>
        </div>
      </Reveal>
    </section>
  </>;
}
