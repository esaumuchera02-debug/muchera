import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, BadgeCheck, Clapperboard, Palette, Printer, Sparkles, Video, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageReveal, Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
import { contact } from "@/lib/site";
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
    const description = "MUCHERA ORIGIN is a Nairobi creative studio for graphic design, professional printing and video editing. Explore design, print and motion services.";
    const head = pageHead("/", "MUCHERA ORIGIN | Design, Print & Motion Studio in Nairobi", description);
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

const featuredServices = ["bulk-printing", "bulk-photocopying", "roll-up-banner-printing", "business-card-printing", "logo-design", "reels-editing"]
  .flatMap((slug) => {
    const service = serviceCatalog.find((item) => item.slug === slug);
    return service ? [service] : [];
  });
const heroTiles = [
  { label: "Graphic Design", image: designImg },
  { label: "Professional Printing", image: printImg },
  { label: "Video Editing", image: motionImg },
  { label: "Creative Direction", image: hero.url },
];
const proofItems = ["Graphic Design", "Professional Printing", "Bulk Printing", "Video Editing", "Nairobi, Kenya", "Creative Studio"];
const stats = [
  { value: "03", label: "Creative disciplines" },
  { value: "04", label: "Steps in our process" },
  { value: String(serviceCatalog.filter((item) => item.slug !== "phone-accessories").length), label: "Listed creative services" },
  { value: "01", label: "Studio. One point of contact." },
];

function Home() {
  return (
    <>
      <section className="muchera-hero">
        <div className="container-x muchera-hero-grid">
          <div className="min-w-0">
            <Reveal>
              <span className="muchera-hero-badge"><Sparkles className="h-4 w-4" /> Design, print & motion · Nairobi, Kenya</span>
              <h1 className="muchera-hero-title"><span className="violet">Ideas you</span> <span className="amber">can see.</span><br /><span className="violet">Brands you</span> <span className="amber">remember.</span></h1>
              <p className="muchera-hero-lead">From thoughtful graphic design and professional printing to video editing and motion graphics, we turn your ideas into work people notice.</p>
            </Reveal>
            <Reveal delay={0.1} className="muchera-hero-actions">
              <Button asChild size="xl" className="btn-primary-light"><a href={`${contact.whatsapp}?text=${encodeURIComponent("Hello Muchera, I'd like a quote for my project.")}`} target="_blank" rel="noopener noreferrer"><MessageCircle /> Get a quote <ArrowUpRight /></a></Button>
              <Button asChild size="xl" variant="outline" className="btn-secondary-light"><Link to="/work">View our work <ArrowRight /></Link></Button>
            </Reveal>
            <Reveal delay={0.18} className="muchera-hero-chips">
              <div className="muchera-hero-chip"><span className="muchera-hero-chip-icon"><Palette className="h-5 w-5" /></span><div><b>Design with purpose</b><small>Identity, layout & creative</small></div></div>
              <div className="muchera-hero-chip"><span className="muchera-hero-chip-icon"><Printer className="h-5 w-5" /></span><div><b>Print that delivers</b><small>Business, bulk & large format</small></div></div>
              <div className="muchera-hero-chip"><span className="muchera-hero-chip-icon"><Video className="h-5 w-5" /></span><div><b>Motion that moves</b><small>Reels, promos & video edits</small></div></div>
            </Reveal>
          </div>
          <Reveal delay={0.15} className="muchera-hero-panel">
            <div className="muchera-hero-float top"><b>Ideas → Impact</b><small>One creative partner</small></div>
            <div className="muchera-hero-tiles">
              {heroTiles.map((tile) => <div className="muchera-hero-tile" key={tile.label}><ImageReveal src={tile.image} alt={tile.label} width={900} height={900} /><span>{tile.label}</span></div>)}
            </div>
            <div className="muchera-hero-float bottom"><b>Design · Print · Motion</b><small>MUCHERA ORIGIN</small></div>
          </Reveal>
        </div>
      </section>

      <div className="muchera-proof-strip" aria-label="Our creative services">
        <div className="muchera-proof-track">
          {[...proofItems, ...proofItems].map((item, i) => <span className="muchera-proof-item" key={`${item}-${i}`}><i className="muchera-proof-dot" />{item}</span>)}
        </div>
      </div>

      <section className="section-y surface-soft" id="services">
        <div className="container-x">
          <Reveal className="muchera-section-heading"><SectionLabel index="01">What we do</SectionLabel><h2 className="text-headline mt-5">Our core <span className="text-brand">services.</span></h2><p className="sub mx-auto mt-4 max-w-2xl">Creative solutions for businesses, organisations, students and individuals — from the first concept to the finished piece.</p></Reveal>
          <div className="muchera-service-grid">
            {featuredServices.map((service, i) => {
              const price = priceFor(service.department, service.slug)?.options[0];
              const Icon = [Printer, Clapperboard, BadgeCheck, Palette, Sparkles, Video][i % 6];
              return <Reveal key={service.slug} delay={i * 0.045}><ServiceLink service={service} className="muchera-service-card group block"><span className="muchera-service-icon"><Icon className="h-6 w-6" /></span><h3>{service.name}</h3><p>{service.description}</p><span className="inline-flex items-center gap-2 text-sm font-bold text-brand">Explore service <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" /></span><span className="service-price">{price ? `From KES ${price.amount.toLocaleString("en-KE")} / ${price.unit}` : "Request a quote"}</span></ServiceLink></Reveal>;
            })}
          </div>
          <Reveal className="mt-10 text-center"><Button asChild size="pill"><Link to="/services">Explore all services <ArrowRight /></Link></Button></Reveal>
        </div>
      </section>

      <section className="muchera-featured-work section-y" id="work">
        <div className="container-x mb-12 flex flex-wrap items-end justify-between gap-5">
          <Reveal><SectionLabel index="02" dark>Featured work</SectionLabel><h2 className="text-headline mt-5">Creative directions.<br /><span className="text-violet-300">Made to stand out.</span></h2><p className="mt-4 max-w-xl text-sm text-slate-300">A look across design, print and motion concepts. Concept pieces are labelled clearly.</p></Reveal>
          <Button asChild variant="outline" className="border-white/40 text-white hover:bg-white hover:text-slate-950"><Link to="/work">View portfolio <ArrowUpRight /></Link></Button>
        </div>
        <div className="muchera-work-marquee">
          <div className="muchera-work-track">
            {[...portfolioProjects, ...portfolioProjects].map((project, i) => <Link key={`${project.slug}-${i}`} to="/work/$project" params={{ project: project.slug }} className="muchera-work-card"><div className="muchera-work-image"><ImageReveal src={project.image} alt={project.alt} width={900} height={1100} /><span className="absolute left-3 top-3 rounded-full bg-violet-700 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">{project.placeholder ? "Concept" : "Project"}</span></div><div className="muchera-work-info"><small>{project.category}</small><h3>{project.title}</h3></div></Link>)}
          </div>
        </div>
      </section>

      <section className="section-y">
        <div className="container-x">
          <Reveal className="muchera-section-heading"><SectionLabel index="03">How we work</SectionLabel><h2 className="text-headline mt-5">From brief to <span className="text-brand">brilliant.</span></h2><p className="sub mx-auto mt-4 max-w-xl">A clear, collaborative process keeps every project moving in the right direction.</p></Reveal>
          <div className="mt-12 grid gap-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["01", "Discover", "We understand your goals, audience, timeline and requirements."],
              ["02", "Create", "We develop the design, print plan or video direction."],
              ["03", "Refine", "We review the details together and make the agreed adjustments."],
              ["04", "Deliver", "Your approved files or finished materials are prepared for delivery."],
            ].map(([number, title, description]) => <Reveal key={number}><span className="text-sm font-bold text-brand">{number}</span><h3 className="mt-4 text-2xl font-bold">{title}</h3><p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">{description}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="muchera-stats section-y">
        <div className="container-x"><div className="muchera-stats-grid">
          {stats.map((stat) => <Reveal key={stat.label} className="muchera-stat"><b>{stat.value}</b><span>{stat.label}</span></Reveal>)}
        </div></div>
      </section>

      <section className="muchera-cta section-y" id="contact">
        <div className="container-x text-center">
          <Reveal><SectionLabel dark>Start a project</SectionLabel><h2 className="text-display mx-auto mt-7 max-w-5xl text-white">Have an idea? <span className="text-violet-300">Let’s bring it to life.</span></h2><p className="mx-auto mt-5 max-w-xl text-slate-300">Tell us what you are working on. We’ll help you choose the right creative direction and next steps.</p></Reveal>
          <Reveal delay={0.1} className="mt-9"><Button asChild size="xl" className="bg-white text-slate-950 hover:bg-violet-100"><Link to="/contact">Start a project <ArrowUpRight /></Link></Button></Reveal>
          <StudioContactDetails compact />
        </div>
      </section>
    </>
  );
}
