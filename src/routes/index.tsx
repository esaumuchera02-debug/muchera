import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, MessageCircle } from "lucide-react";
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
  .flatMap((slug) => {
    const service = serviceCatalog.find((item) => item.slug === slug);
    return service ? [service] : [];
  });
const process = [
  { n: "01", t: "Discover", d: "We learn your goals, audience and constraints before anything is drawn." },
  { n: "02", t: "Create", d: "Concepts take shape across design, print and motion." },
  { n: "03", t: "Refine", d: "We sharpen every detail with your feedback until it is right." },
  { n: "04", t: "Deliver", d: "Final files and finished prints, on time and ready to use." },
];

function Home() {
  return (
    <>
      <section className="origin-hero">
        <div className="container-x origin-hero-grid">
          <div className="min-w-0">
            <Reveal>
              <p className="origin-kicker"><span /> Independent creative studio · Nairobi, Kenya</p>
              <h1 className="origin-title">We turn ideas into <span>visual experiences.</span></h1>
              <p className="origin-lead">From graphic design to professional printing and video production, we help ideas take shape.</p>
            </Reveal>
            <Reveal delay={0.12} className="flex flex-wrap gap-3">
              <Button asChild variant="brand-light" size="xl">
                <a href={`${contact.whatsapp}?text=${encodeURIComponent("Hello Muchera, I'd like a quote for my project.")}`} target="_blank" rel="noopener noreferrer"><MessageCircle />Explore our services <ArrowUpRight /></a>
              </Button>
              <Button asChild variant="brand-outline-light" size="xl">
                <Link to="/work">View our work <ArrowRight /></Link>
              </Button>
            </Reveal>
          </div>
          <Reveal delay={0.16} className="origin-visual" aria-hidden="true">
            <div className="origin-tile origin-tile-design"><span>DESIGN</span><i /></div>
            <div className="origin-tile origin-tile-print"><span>PRINT</span><i /></div>
            <div className="origin-tile origin-tile-motion"><span>MOTION</span><i /></div>
          </Reveal>
        </div>
      </section>

      <section className="section-y">
        <div className="container-x origin-intro">
          <Reveal><SectionLabel index="01">About the studio</SectionLabel><h2 className="text-headline mt-6">Creativity meets purpose.</h2></Reveal>
          <Reveal delay={0.1}>
            <p className="origin-intro-copy">MUCHERA ORIGIN is an independent creative studio. We design, print and animate for brands that want to be remembered, with one team and one standard of craft from first sketch to final delivery.</p>
            <Link to="/about" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold">More about the studio <ArrowUpRight className="h-4 w-4" /></Link>
          </Reveal>
        </div>
      </section>

      <section className="surface-soft section-y" id="services">
        <div className="container-x">
          <Reveal><SectionLabel index="02">What we do</SectionLabel><h2 className="text-headline mt-6 max-w-3xl">Three studios.<br />One creative standard.</h2></Reveal>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {services.map((service, i) => (
              <Reveal key={service.slug} delay={i * 0.08}>
                <Link to={service.to} className="origin-service-card group block">
                  <div className="origin-service-image">
                    <ImageReveal src={serviceImages[service.slug]} alt={service.name} width={1200} height={1504} className="h-full w-full" />
                    <span>{["Dz", "Pr", "Mo"][i]}</span>
                  </div>
                  <div className="p-6 sm:p-7">
                    <div className="flex items-center justify-between gap-3"><h3 className="font-display text-2xl">{service.name}</h3><ArrowUpRight className="h-5 w-5 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" /></div>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{service.desc}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.15} className="mt-12 flex justify-end"><Button asChild variant="brand" size="pill"><Link to="/services">Explore all services <ArrowRight /></Link></Button></Reveal>
        </div>
      </section>

      <section className="origin-work section-y" id="work">
        <div className="container-x"><Reveal><SectionLabel index="03" dark>Portfolio</SectionLabel><h2 className="text-headline mt-6 text-paper">Selected work.</h2><p className="mt-4 text-sm text-silver">Explore creative directions across design, print and motion.</p></Reveal></div>
        <div className="origin-marquee mt-14">
          <div className="origin-marquee-track">
            {[...portfolioProjects, ...portfolioProjects].map((project, i) => (
              <Link key={`${project.slug}-${i}`} to="/work/$project" params={{ project: project.slug }} className="origin-work-card group">
                <div className="origin-work-image"><ImageReveal src={project.image} alt={project.alt} width={900} height={1100} className="h-full w-full" /></div>
                <span>{project.category}</span><h3>{project.title}</h3>
              </Link>
            ))}
          </div>
        </div>
        <div className="container-x mt-10"><Button asChild variant="brand-light" size="pill"><Link to="/work">View all projects <ArrowUpRight /></Link></Button></div>
      </section>

      <section className="section-y">
        <div className="container-x">
          <Reveal><SectionLabel index="04">How we work</SectionLabel><h2 className="text-headline mt-6">Our process.</h2></Reveal>
          <div className="origin-steps mt-14">
            {process.map((step, i) => <Reveal key={step.n} delay={i * 0.07} className="origin-step"><b>{step.n}</b><h3>{step.t}</h3><p>{step.d}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="surface-soft section-y">
        <div className="container-x">
          <div className="origin-stats">
            <Reveal><b>03</b><span>Creative studios</span></Reveal>
            <Reveal delay={0.07}><b>04</b><span>Steps to delivery</span></Reveal>
            <Reveal delay={0.14}><b>{serviceCatalog.length}+</b><span>Services available</span></Reveal>
            <Reveal delay={0.21}><b>01</b><span>Nairobi creative studio</span></Reveal>
          </div>
        </div>
      </section>

      <section className="origin-contact section-y" id="contact">
        <div className="container-x text-center">
          <Reveal><SectionLabel dark>Start a project</SectionLabel><h2 className="text-display mx-auto mt-8 max-w-5xl text-paper">Have an idea? <span className="text-silver">Let’s make it happen.</span></h2><p className="mx-auto mt-6 max-w-xl text-silver">Tell us what you have in mind. We’ll help you bring it to life.</p></Reveal>
          <Reveal delay={0.12} className="mt-10"><Button asChild variant="brand-light" size="xl"><Link to="/contact">Start a project <ArrowUpRight /></Link></Button></Reveal>
          <StudioContactDetails compact />
        </div>
      </section>

      <section className="section-y">
        <div className="container-x">
          <Reveal><SectionLabel>Popular services</SectionLabel><h2 className="text-headline mt-6">A few ways we can help.</h2></Reveal>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popularServices.map((service) => {
              const price = priceFor(service.department, service.slug)?.options[0];
              return <ServiceLink key={service.slug} service={service} className="flex min-w-0 flex-col rounded-xl border border-line bg-paper p-4 transition-colors hover:border-ink"><span className="font-semibold">{service.name}</span><span className="mt-2 text-sm text-muted-foreground">{price ? `From KES ${price.amount.toLocaleString("en-KE")} / ${price.unit}` : "Request a quote"}</span></ServiceLink>;
            })}
          </div>
        </div>
      </section>
    </>
  );
}
