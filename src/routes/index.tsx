import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, Clapperboard, Eye, MessageCircle, Palette, Printer, Sparkles, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
import { contact } from "@/lib/site";
import { serviceCatalog } from "@/lib/service-catalog";
import { priceFor } from "@/lib/service-prices";
import { ServiceLink } from "@/components/site/ServicePage";
import { pageHead, schemaScript, siteOrigin, studioSchema, websiteSchema } from "@/lib/seo";
import hero from "@/assets/team-workspace.webp.asset.json";
import printImg from "@/assets/print-studio-color.webp";
import { StudioContactDetails } from "@/components/site/StudioContactDetails";
import { ProductMarquee } from "@/components/site/ProductMarquee";
import { StatsBand } from "@/components/site/StatsBand";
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

const featuredServiceSlugs = ["bulk-printing", "bulk-photocopying", "roll-up-banner-printing", "business-card-printing", "logo-design", "reels-editing"];
const featuredServices = featuredServiceSlugs.flatMap((slug) => {
  const service = serviceCatalog.find((item) => item.slug === slug);
  return service ? [service] : [];
});
const featuredProductSlugs = ["business-card-printing", "roll-up-banner-printing", "flyer-printing", "brochures", "stickers-labels", "corporate-branding"];
const featuredProducts = featuredProductSlugs.flatMap((slug) => {
  const service = serviceCatalog.find((item) => item.slug === slug);
  return service ? [service] : [];
});
const heroTiles = [
  { label: "Graphic Design", image: "https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1000&q=82" },
  { label: "Professional Printing", image: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=1000&q=85" },
  { label: "Video Editing", image: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1000&q=82" },
  { label: "Creative Direction", image: "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=1000&q=85" },
];
const capabilityItems = ["Graphic Design", "Professional Printing", "Bulk Printing", "Video Editing", "Brand Identity", "Motion Graphics"];
const serviceIcons = [Printer, Clapperboard, BadgeCheck, Palette, Sparkles, Video];
const studioStats = [
  { value: 3, label: "Creative disciplines", icon: Palette, minDigits: 2 },
  { value: 4, label: "Steps in our process", icon: Printer, minDigits: 2 },
  { value: serviceCatalog.filter((item) => item.slug !== "phone-accessories").length, label: "Listed creative services", icon: BadgeCheck, minDigits: 2 },
  { value: 1, label: "Studio. One point of contact.", icon: Sparkles, minDigits: 2 },
];

function CountUp({ value, suffix = "", minDigits = 1 }: { value: number; suffix?: string; minDigits?: number }) {
  const element = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    const animate = () => {
      if (reduced) {
        setCount(value);
        return;
      }
      const start = performance.now();
      const duration = 1500;
      const tick = (now: number) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.round(value * eased));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        animate();
        observer?.disconnect();
      }
    }, { threshold: 0.45 });
    observer.observe(node);
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return <span ref={element}>{String(count).padStart(minDigits, "0")}{suffix}</span>;
}

function Home() {
  return (
    <>
      <section className="origin-hero">
        <div className="origin-hero-bg" aria-hidden="true"><img src={hero.url} alt="" /></div>
        <div className="container-x origin-hero-grid">
          <div className="origin-hero-copy">
            <Reveal>
              <div className="origin-mobile-trust"><span aria-hidden="true" />Nairobi-based creative services · Serving Kenya</div>
              <h1 className="origin-title"><span className="origin-title-line"><span>Ideas you</span> <em>can see.</em></span><span className="origin-title-line"><span>Brands you</span> <em>remember.</em></span></h1>
              <p className="origin-lead">Design, professional printing and video editing for brands and businesses that want to stand out.</p>
            </Reveal>
            <Reveal delay={0.1} className="origin-actions origin-actions-desktop">
              <Button asChild size="xl" className="origin-primary-btn"><Link to="/services">Explore our services <ArrowRight /></Link></Button>
              <Button asChild size="xl" variant="outline" className="origin-ghost-btn"><Link to="/work">View our work <ArrowRight /></Link></Button>
            </Reveal>
            <Reveal delay={0.1} className="origin-actions origin-actions-mobile">
              <Button asChild size="xl" className="origin-primary-btn"><Link to="/services">Explore services <ArrowRight /></Link></Button>
              <Button asChild size="xl" variant="outline" className="origin-ghost-btn"><a href={`${contact.whatsapp}?text=${encodeURIComponent("Hello Muchera Origin, I'd like a quote.")}`} target="_blank" rel="noopener noreferrer">WhatsApp quote <MessageCircle /></a></Button>
            </Reveal>
            <p className="origin-mobile-assurance">Fast turnaround <span>·</span> M-Pesa accepted <span>·</span> Delivery available</p>
            <nav className="origin-mobile-departments" aria-label="Explore creative departments">
              <Link to="/services/design"><Palette /><span>Graphic Design</span><ArrowUpRight /></Link>
              <Link to="/services"><Printer /><span>Printing</span><ArrowUpRight /></Link>
              <Link to="/services/motion"><Video /><span>Video & Motion</span><ArrowUpRight /></Link>
            </nav>
            <Reveal delay={0.16} className="mt-4 origin-track-desktop">
              <Link to="/track" search={{ order: "", token: "" }} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-current/80 underline-offset-4 transition-colors hover:text-current hover:underline">
                Already placed an order? Track it here <ArrowRight className="h-4 w-4" />
              </Link>
            </Reveal>
            <Reveal delay={0.18} className="origin-chips">
              <div className="origin-chip"><span><Palette /></span><div><b>Design with purpose</b><small>Identity, layout & creative</small></div></div>
              <div className="origin-chip"><span><Printer /></span><div><b>Print that delivers</b><small>Business, bulk & large format</small></div></div>
              <div className="origin-chip"><span><Video /></span><div><b>Motion that moves</b><small>Reels, promos & video edits</small></div></div>
            </Reveal>
          </div>

          <Reveal delay={0.15} className="origin-hero-visual origin-hero-visual-desktop">
            <div className="origin-float origin-float-top"><b><CountUp value={studioStats[2]?.value ?? 0} suffix="+" /></b><small>Design, print & motion services</small></div>
            <div className="origin-tiles">
              {heroTiles.map((tile) => <div className="origin-tile" key={tile.label}><img src={tile.image} alt={tile.label} loading="lazy" /><span>{tile.label}</span></div>)}
            </div>
            <div className="origin-float origin-float-bottom"><b>MUCHERA ORIGIN</b><small>Design · Print · Motion</small></div>
          </Reveal>
          <div className="origin-mobile-showcase" aria-label="Featured Muchera Origin services">
            <div className="origin-mobile-showcase-heading"><span>Selected services</span><b>{studioStats[2]?.value ?? 0}+ services</b></div>
            <div className="origin-mobile-showcase-track">
              {featuredServices.map((service) => {
                const price = priceFor(service.department, service.slug)?.options[0];
                return <article className="origin-mobile-showcase-card" key={service.slug}>
                  <ServiceLink service={service} className="origin-mobile-showcase-link">
                    <img src={service.image} alt={service.name} loading="lazy" />
                    <span className="origin-mobile-showcase-copy"><b>{service.name}</b><small>{price ? `From KES ${price.amount.toLocaleString("en-KE")} / ${price.unit}` : "Request a quote"}</small></span>
                    <ArrowUpRight aria-hidden="true" />
                  </ServiceLink>
                </article>;
              })}
            </div>
            <p className="origin-mobile-swipe-hint">Swipe to explore <ArrowRight aria-hidden="true" /></p>
          </div>
        </div>
        <a className="origin-scroll-cue" href="#trusted" aria-label="Scroll to explore"><span /></a>
      </section>

      <ProductMarquee />

      <section className="origin-section origin-services" id="services">
        <div className="container-x">
          <div className="origin-services-intro">
            <Reveal className="origin-section-heading">
              <p className="origin-eyebrow">WHAT WE OFFER</p>
              <h2>Our core <span>services.</span></h2>
              <p>Creative solutions for businesses, organisations, students and individuals — from the first concept to the finished piece.</p>
            </Reveal>
            <Reveal delay={0.12} className="origin-services-photo-wrap">
              <img className="origin-services-photo" src={printImg} alt="Professional printing and creative production at Muchera Origin" loading="lazy" />
              <span className="origin-services-photo-caption">From concept to finished work</span>
            </Reveal>
          </div>
          <div className="origin-service-grid">
            {featuredServices.map((service, i) => {
              const price = priceFor(service.department, service.slug)?.options[0];
              const Icon = serviceIcons[i % serviceIcons.length] ?? Printer;
              return <Reveal key={service.slug} delay={i * 0.055}><ServiceLink service={service} className="origin-service-card group">
                <div className="origin-service-image"><img src={service.image} alt={service.name} loading="lazy" /><span className="origin-service-image-overlay" /></div>
                <div className="origin-service-content">
                  <span className="origin-service-icon"><Icon /></span>
                  <h3>{service.name}</h3>
                  <p>{service.description}</p>
                  <span className="origin-card-link">Learn more <ArrowUpRight /></span>
                  <small className="origin-price">{price ? `From KES ${price.amount.toLocaleString("en-KE")} / ${price.unit}` : "Request a quote"}</small>
                </div>
              </ServiceLink></Reveal>;
            })}
          </div>
          <Reveal className="origin-all-services"><Button asChild variant="outline" size="lg"><Link to="/services">Explore all services <ArrowRight /></Link></Button></Reveal>
        </div>
      </section>

      <section className="origin-products" id="products">
        <div className="container-x origin-products-head">
          <div><p className="origin-eyebrow">FEATURED SERVICES</p><h2>Popular <span>print & creative work.</span></h2><p>Explore selected print formats and creative services. Open a service to see details or request a quote.</p></div>
          <Button asChild variant="outline" className="origin-products-all"><Link to="/services">View all services <ArrowUpRight /></Link></Button>
        </div>
        <div className="origin-product-marquee">
          <div className="origin-product-track">
            {[...featuredProducts, ...featuredProducts].map((product, i) => (
              <article className="origin-product-card" key={`${product.slug}-${i}`}>
                <div className="origin-product-image">
                  <img src={product.image} alt={product.name} loading="lazy" />
                  <span className="origin-product-tag">{product.department === "printing" ? "Print service" : "Creative service"}</span>
                  <div className="origin-product-actions">
                    <ServiceLink service={product} className="origin-product-action"><Eye aria-label={`View ${product.name}`} /></ServiceLink>
                    <a className="origin-product-action" href={`${contact.whatsapp}?text=${encodeURIComponent(`Hello Muchera, I'd like a quote for ${product.name}.`)}`} target="_blank" rel="noopener noreferrer" aria-label={`Request a quote for ${product.name}`}><MessageCircle /></a>
                  </div>
                </div>
                <div className="origin-product-info">
                  <small>{product.department === "printing" ? "PRINT & PRODUCTION" : "DESIGN & CREATIVE"}</small>
                  <h3>{product.name}</h3>
                  <ServiceLink service={product} className="origin-product-quote">Explore service <ArrowRight /></ServiceLink>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <StatsBand />

      <section className="origin-cta" id="contact">
        <div className="container-x origin-cta-inner">
          <Reveal>
            <p className="origin-eyebrow">LET'S CREATE SOMETHING</p>
            <h2>Have an idea? <span>Let's bring it to life.</span></h2>
            <p>Tell us what you are working on. We'll help you choose the right creative direction and next steps.</p>
            <div className="origin-cta-actions">
              <Button asChild size="xl" className="origin-cta-button"><Link to="/contact">Start a project <ArrowUpRight /></Link></Button>
              <Button asChild size="xl" variant="outline" className="origin-cta-outline"><a href={contact.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp Muchera <MessageCircle /></a></Button>
            </div>
          </Reveal>
          <StudioContactDetails compact />
        </div>
      </section>
    </>
  );
}
