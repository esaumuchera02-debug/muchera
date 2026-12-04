import { breadcrumbs, pageHead, schemaScript } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
import { ArrowUpRight } from "lucide-react";
import { contact } from "@/lib/site";

const description = "MUCHERA ORIGIN is a Nairobi creative studio offering graphic design, professional printing and video editing under one roof.";

const studios = [
  { name: "Design Studio", to: "/services/design", text: "Logos, brand identities, flyers, menus, company profiles and social media graphics shaped around your audience." },
  { name: "Print Studio", to: "/services/printing", text: "Business cards, flyers, posters, documents, bulk printing and lamination with published rates and clear turnaround times." },
  { name: "Motion Studio", to: "/services/motion", text: "Reels, TikTok, YouTube and promotional edits that turn raw footage into clear, platform-ready stories." },
] as const;

const approach = [
  ["One studio, start to finish", "Design your artwork, print it and promote it on video without coordinating several suppliers."],
  ["Clear pricing", "Printing rates and turnaround options are published on each service page, and every quote is confirmed before work begins."],
  ["Easy ordering", "Request a quote online, upload your files, or message us directly on WhatsApp."],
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
    <section className="about-hero container-x section-y">
      <Reveal>
        <SectionLabel>About / MUCHERA ORIGIN</SectionLabel>
        <h1 className="text-display mt-8 max-w-5xl">Creativity Without Limits.</h1>
        <p className="mt-8 max-w-2xl text-lg text-muted-foreground">We turn ideas into visual experiences. MUCHERA ORIGIN is an independent creative studio in {contact.location} bringing graphic design, professional printing and video editing together, so your brand looks consistent on paper, on screen and everywhere in between.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="brand" size="pill"><a href="https://www.fiverr.com/s/61zGX5X" target="_blank" rel="noopener noreferrer">Hire Me on Fiverr <ArrowUpRight /></a></Button>
          <Button asChild variant="brand-outline" size="pill"><a href="https://www.upwork.com/freelancers/~01693ddf17d4f92d84?mp_source=share" target="_blank" rel="noopener noreferrer">Hire Me on Upwork <ArrowUpRight /></a></Button>
        </div>
      </Reveal>
    </section>
    <section className="about-studios bg-ink text-paper">
      <div className="container-x section-y">
        <h2 className="font-display text-3xl md:text-4xl">Three studios, one standard.</h2>
        <div className="about-studios-grid mt-10 grid gap-6 md:grid-cols-3">
          {studios.map(s => <Link key={s.name} to={s.to} className="rounded-2xl border border-paper/15 p-6 transition-colors hover:border-paper/40">
            <h3 className="font-display text-xl">{s.name}</h3>
            <p className="mt-3 text-paper/70">{s.text}</p>
          </Link>)}
        </div>
      </div>
    </section>
    <section className="container-x section-y">
      <h2 className="font-display text-3xl md:text-4xl">How we work</h2>
      <div className="mt-10 grid gap-8 md:grid-cols-3">
        {approach.map(([t, d]) => <div key={t}><h3 className="font-display text-xl">{t}</h3><p className="mt-3 text-muted-foreground">{d}</p></div>)}
      </div>
      <Button asChild variant="brand" size="xl" className="mt-12"><Link to="/contact">Start a Project</Link></Button>
    </section>
  </>;
}
