import { ProductMarquee } from "@/components/site/ProductMarquee";
import { StatsBand } from "@/components/site/StatsBand";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Check, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageReveal, Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
import { contact, services } from "@/lib/site";
import { portfolioProjects } from "@/lib/portfolio";
import { serviceCatalog } from "@/lib/service-catalog";
import { priceFor } from "@/lib/service-prices";
import { ServiceLink } from "@/components/site/ServicePage";
import { pageHead, schemaScript, siteOrigin, studioSchema, websiteSchema } from "@/lib/seo";
import hero from "@/assets/team-workspace.webp.asset.json";
import designImg from "@/assets/design-studio-color.webp";
import printImg from "@/assets/print-studio-color.webp";
import motionImg from "@/assets/motion-studio-color.webp";
import { StudioContactDetails } from "@/components/site/StudioContactDetails";
import { studioProfileQuery } from "@/lib/studio-profile";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(studioProfileQuery),
  head: () => {
    const description = "MUCHERA ORIGIN is a Nairobi creative studio for graphic design, business and bulk printing, and video editing for Reels, TikTok and YouTube.";
    const head = pageHead("/", "Creative Studio in Nairobi | MUCHERA ORIGIN", description);
    return {
      ...head,
      meta: [...head.meta, { property: "og:image", content: new URL(hero.url, siteOrigin).href }, { name: "twitter:image", content: new URL(hero.url, siteOrigin).href }],
      scripts: schemaScript({
        ...studioSchema,
        description,
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Design, printing and video services",
          itemListElement: serviceCatalog.filter((service) => service.slug !== "phone-accessories").map((service) => ({
            "@type": "Offer",
            itemOffered: { "@id": `${siteOrigin}/services/${service.department}/${service.slug}#service` },
          })),
        },
      }, websiteSchema),
    };
  },
  component: Home,
});

const serviceImages = { design: designImg, print: printImg, motion: motionImg } as const;

const popularServices = ["roll-up-banner-printing", "bulk-photocopying", "business-card-printing", "logo-design", "reels-editing"]
  .flatMap(slug => {
    const service = serviceCatalog.find(item => item.slug === slug);
    return service ? [service] : [];
  });

const work = portfolioProjects.map((project, i) => ({ ...project, span: i === 0 || i === 3 ? "lg:col-span-7" : "lg:col-span-5", ratio: i === 0 || i === 3 ? "aspect-[4/3]" : "aspect-[4/5]" }));

const process = [
  { n: "01", t: "Discover", d: "We listen, research and define what success looks like for your idea." },
  { n: "02", t: "Create", d: "Concepts take shape across design, print and motion." },
  { n: "03", t: "Refine", d: "Every detail is tuned until it feels inevitable." },
  { n: "04", t: "Deliver", d: "Final files, printed pieces and edits — on time, ready to launch." },
];

function Home() {
  return (
    <>
      {/* HERO — editorial studio introduction */}
      <section className="container-x pb-16 pt-8 lg:pb-24 lg:pt-14">
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_.98fr] lg:gap-10">
          <div className="min-w-0">
            <Reveal>
              <div className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-ink" />
                Independent creative studio · Nairobi, Kenya
              </div>
              <h1 className="home-hero-title mt-8 max-w-[12ch] font-display text-[clamp(3.3rem,7vw,6.8rem)] leading-[.94] tracking-[-.065em]">
                Ideas, shaped into <span className="text-silver">work that moves.</span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground lg:text-xl">
                Thoughtful graphic design, professional printing and video editing — bringing your brand, message and ideas to life from one Nairobi studio.
              </p>
            </Reveal>
            <Reveal delay={0.12} className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="brand" size="xl" className="h-auto min-h-12 whitespace-normal px-6 py-3">
                <a href={`${contact.whatsapp}?text=${encodeURIComponent("Hello Muchera, I'd like a quote for my project.")}`} target="_blank" rel="noopener noreferrer"><MessageCircle />Start a project <ArrowUpRight /></a>
              </Button>
              <Button asChild variant="brand-outline" size="xl" className="h-auto min-h-12 px-6 py-3">
                <Link to="/services">Explore services <ArrowRight /></Link>
              </Button>
            </Reveal>
            <Reveal delay={0.2} className="mt-12 grid max-w-xl grid-cols-3 gap-3 border-t border-line pt-6">
              {[["01", "Design"], ["02", "Print"], ["03", "Motion"]].map(([n, label]) => (
                <div key={n}>
                  <span className="text-xs tracking-widest text-muted-foreground">{n}</span>
                  <p className="mt-2 text-base font-semibold sm:text-lg">{label}</p>
                </div>
              ))}
            </Reveal>
          </div>

          <div className="relative mx-auto w-full max-w-2xl lg:ml-auto">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <Reveal className="pt-8 sm:pt-12">
                <Link to="/services/design" className="group block">
                  <ImageReveal src={designImg} alt="Graphic design and brand identity work" width={1200} height={1504} className="aspect-[4/5] rounded-2xl sm:rounded-3xl" />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold sm:text-base">Graphic design</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                  </div>
                </Link>
              </Reveal>
              <Reveal delay={0.1} className="pb-8 sm:pb-12">
                <Link to="/services/printing" className="group block">
                  <ImageReveal src={printImg} alt="Professional print production" width={1200} height={1504} className="aspect-[4/5] rounded-2xl sm:rounded-3xl" />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold sm:text-base">Print studio</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                  </div>
                </Link>
              </Reveal>
              <Reveal delay={0.16} className="-mt-8 sm:-mt-12">
                <Link to="/services/motion" className="group block">
                  <ImageReveal src={motionImg} alt="Video editing and motion creative" width={1200} height={1504} className="aspect-[4/5] rounded-2xl sm:rounded-3xl" />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold sm:text-base">Video &amp; motion</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                  </div>
                </Link>
              </Reveal>
              <Reveal delay={0.22} className="flex flex-col justify-end rounded-2xl bg-ink p-5 text-paper sm:rounded-3xl sm:p-7">
                <span className="text-xs font-semibold uppercase tracking-[.18em] text-silver">The approach</span>
                <p className="mt-4 font-display text-2xl leading-tight sm:text-3xl">Clear thinking. Considered craft. Work that lasts.</p>
                <Link to="/about" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-paper/80 hover:text-paper">Meet the studio <ArrowUpRight className="h-4 w-4" /></Link>
              </Reveal>
            </div>
            <div className="pointer-events-none absolute -right-2 top-4 -z-10 h-28 w-28 rounded-full border border-line sm:-right-5 sm:top-8 sm:h-40 sm:w-40" />
          </div>
        </div>

        <Reveal delay={0.25} className="mt-12 border-t border-line pt-6 lg:mt-16">
          <div className="grid gap-6 md:grid-cols-[.8fr_2fr] md:items-start">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">Popular services</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {popularServices.map(service => {
                const price = priceFor(service.department, service.slug)?.options[0];
                return <ServiceLink key={service.slug} service={service} className="flex min-w-0 flex-col rounded-xl border border-line bg-paper p-4 transition-colors hover:border-ink">
                  <span className="font-semibold">{service.name}</span>
                  <span className="mt-2 text-sm text-muted-foreground">{price ? `From KES ${price.amount.toLocaleString("en-KE")} / ${price.unit}` : "Request a quote"}</span>
                </ServiceLink>;
              })}
            </div>
          </div>
        </Reveal>
        <StudioContactDetails compact />
      </section>

      {/* INTRO — dark */}
      <section className="surface-dark section-y">
        <div className="container-x grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-4"><SectionLabel index="01" dark>Studio</SectionLabel></Reveal>
          <div className="lg:col-span-8">
            <Reveal><h2 className="text-headline">Creativity meets purpose.</h2></Reveal>
            <Reveal delay={0.1}>
              <p className="mt-10 max-w-2xl text-xl leading-relaxed text-silver lg:text-2xl">
                MUCHERA ORIGIN is an independent studio where design, print and motion live under one roof. We believe every idea deserves a form that is clear, considered and impossible to ignore.
              </p>
            </Reveal>
            <Reveal delay={0.2} className="mt-16 grid grid-cols-3 gap-6 border-t border-line-dark pt-10">
              {[["Ngara", "Nairobi studio with delivery zones"], ["Same day", "Banner printing, rush at a fee"], [`${serviceCatalog.length}+`, "Design, print & motion services"]].map(([n, l]) => (
                <div key={l}>
                  <div className="font-display text-2xl sm:text-4xl lg:text-5xl">{n}</div>
                  <div className="mt-2 text-sm text-silver">{l}</div>
                </div>
              ))}
            </Reveal>
          </div>
        </div>
      </section>

      {/* SERVICES — light */}
      <section className="section-y">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <Reveal>
              <SectionLabel index="02">Services</SectionLabel>
              <h2 className="text-headline mt-6 max-w-2xl">Three studios. One standard.</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <Button asChild variant="brand-outline" size="pill"><Link to="/services">All services <ArrowUpRight /></Link></Button>
            </Reveal>
          </div>
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {services.map((s, i) => (
              <Reveal key={s.slug} delay={i * 0.1}>
                <Link to={s.to} className="group block">
                  <ImageReveal src={serviceImages[s.slug]} alt={s.name} width={1200} height={1504} className="aspect-[4/5] rounded-2xl" />
                  <div className="mt-6 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <span className="text-eyebrow text-silver">0{i + 1} / {s.short}</span>
                      <h3 className="mt-2 text-2xl font-medium lg:text-3xl">{s.name}</h3>
                      <p className="mt-3 max-w-xs text-muted-foreground">{s.desc}</p>
                    </div>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 group-hover:bg-ink group-hover:text-paper">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* WORK — soft */}
      <section className="surface-soft section-y">
        <div className="container-x">
          <Reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <SectionLabel index="03">Selected Work</SectionLabel>
              <h2 className="text-headline mt-6">Creative directions.</h2>
              <p className="mt-4 text-sm text-muted-foreground">Illustrative concepts · Not client projects</p>
            </div>
            <Button asChild variant="brand" size="pill"><Link to="/work">View Our Work <ArrowRight /></Link></Button>
          </Reveal>
          <div className="mt-16 grid gap-x-6 gap-y-14 lg:grid-cols-12">
            {work.map((w, i) => (
              <Reveal key={w.title} delay={(i % 2) * 0.1} className={`${w.span} ${i % 2 === 1 ? "lg:mt-24" : ""}`}>
                <Link to="/work/$project" params={{ project: w.slug }} className="group block">
                  <ImageReveal src={w.image} alt={w.alt} width={1200} height={1500} className={`${w.ratio} rounded-2xl`} />
                  <div className="mt-5 flex items-center justify-between gap-4">
                    <h3 className="truncate text-xl font-medium lg:text-2xl">{w.title}</h3>
                    <span className="text-eyebrow shrink-0 rounded-full border border-ink/15 px-3 py-1.5 text-muted-foreground">{w.category}</span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section> <ProductMarquee />

      {/* PROCESS — dark */}
      <section className="surface-dark-2 section-y">
        <div className="container-x">
          <Reveal>
            <SectionLabel index="04" dark>Our Process</SectionLabel>
            <h2 className="text-headline mt-6 max-w-3xl">Discover → Create → Refine → Deliver.</h2>
          </Reveal>
          <div className="mt-16 grid border-t border-line-dark sm:grid-cols-2 lg:grid-cols-4">
            {process.map((p, i) => (
              <Reveal key={p.n} delay={i * 0.1} className="group border-b border-line-dark py-10 sm:pr-8 lg:border-b-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0">
                <span className="text-eyebrow text-silver">{p.n}</span>
                <h3 className="mt-6 text-3xl font-medium transition-transform duration-500 group-hover:translate-x-1">{p.t}</h3>
                <p className="mt-4 text-silver">{p.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
<StatsBand />
      {/* ALL SERVICES — light, searchable list */}
      <section className="section-y border-t border-line">
        <div className="container-x">
          <SectionLabel>Everything we offer</SectionLabel>
          <h2 className="text-headline mt-6 max-w-3xl">All our services in Nairobi.</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {([["design", "Graphic design"], ["printing", "Printing & photocopying"], ["motion", "Video editing & motion"]] as const).map(([dept, label]) => (
              <div key={dept} className="border-t border-line pt-6">
                <h3 className="text-xl font-medium">{label}</h3>
                <ul className="mt-4 space-y-2">
                  {serviceCatalog.filter((sv) => sv.department === dept).map((sv) => (
                    <li key={sv.slug}><ServiceLink service={sv} className="text-muted-foreground transition-colors hover:text-foreground">{sv.name}</ServiceLink></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA — light */}
      <section className="section-y">
        <Reveal className="container-x text-center">
          <SectionLabel>Start a Project</SectionLabel>
          <h2 className="text-display mx-auto mt-8 max-w-5xl">Have an idea? <span className="text-silver">Let's make it happen.</span></h2>
          <Button asChild variant="brand" size="xl" className="mt-12">
            <Link to="/contact">Start a Project <ArrowUpRight /></Link>
          </Button>
        </Reveal>
      </section>
    </>
  );
}
