import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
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
      {/* HERO — light */}
      <section className="container-x pb-16 pt-6 lg:pb-24 lg:pt-10">
        <div className="relative">
            <h1 className="home-hero-title text-display absolute inset-x-5 top-6 z-10 text-paper sm:inset-x-8 sm:top-10 lg:inset-x-12 lg:top-14">
              {["We turn ideas", "into visual", "experiences."].map((line, i) => (
                <span key={line} className="block overflow-hidden pb-[0.08em]">
                  <motion.span className="block" initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 1, delay: 0.1 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}>
                    {i === 2 ? <span className="text-paper/70">{line}</span> : line}
                  </motion.span>
                </span>
              ))}
            </h1>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-2/3 rounded-t-3xl bg-gradient-to-b from-ink/70 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-1/2 rounded-b-3xl bg-gradient-to-t from-ink/80 to-transparent" />

          <ImageReveal src={hero.url} alt="Team working together around a shared table with laptops, notebooks and headphones" width={2000} height={1333} eager className="home-hero-image aspect-[4/5] rounded-3xl sm:aspect-[16/9] lg:aspect-[21/9]" />
          <div className="home-hero-actions absolute inset-x-5 bottom-5 z-10 flex flex-col gap-3 sm:inset-x-8 sm:bottom-8 sm:flex-row lg:inset-x-12">
            <Button asChild variant="brand-light" size="xl" className="h-auto min-h-12 whitespace-normal px-5 py-3 text-center"><Link to="/services">Explore Services &amp; Pricing <ArrowRight /></Link></Button>
            <Button asChild variant="brand-outline-light" size="xl" className="h-auto min-h-12 whitespace-normal bg-ink/50 px-5 py-3 text-center"><a href={`${contact.whatsapp}?text=${encodeURIComponent("Hello Muchera, I'd like a quote for my project.")}`} target="_blank" rel="noopener noreferrer"><MessageCircle />Get a quote on WhatsApp</a></Button>
          </div>
        </div>
        <Reveal delay={0.3} className="mt-6 lg:mt-8">
          <p className="max-w-2xl text-lg text-muted-foreground">Graphic design, professional printing and video editing — one Nairobi studio for every idea.</p>
          <ul aria-label="Why clients choose us" className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {["Published prices, no surprises", "Quotes & orders on WhatsApp", "M-Pesa, bank, card & PayPal"].map(item => <li key={item} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0" />{item}</li>)}
          </ul>
          <div className="mt-6 border-t border-line pt-5">
            <p className="text-sm font-medium">Popular services &amp; starting prices</p>
            <nav aria-label="Popular services" className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {popularServices.map(service => { const price = priceFor(service.department, service.slug)?.options[0]; return <ServiceLink key={service.slug} service={service} className="flex min-w-0 flex-col rounded-xl border border-line bg-paper p-4 transition-colors hover:border-ink"><span className="font-semibold">{service.name}</span><span className="mt-2 text-sm text-muted-foreground">{price ? `From KES ${price.amount.toLocaleString("en-KE")} / ${price.unit}` : "Request a quote"}</span></ServiceLink>; })}
            </nav>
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
      </section>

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
