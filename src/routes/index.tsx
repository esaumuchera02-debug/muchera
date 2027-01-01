import { WrappedPromoBanner } from "@/components/site/WrappedPromoBanner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, Clapperboard, MessageCircle, Palette, Printer, Sparkles, Star, Video } from "lucide-react";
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
import { ConversionOffers } from "@/components/site/ConversionOffers";
import { StatsBand } from "@/components/site/StatsBand";
import { upworkReviews } from "@/lib/portfolio";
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
  { label: "Graphic Design", image: "https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=480&q=76" },
  { label: "Professional Printing", image: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=480&q=76" },
  { label: "Video Editing", image: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=480&q=76" },
  { label: "Creative Direction", image: "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=480&q=76" },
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
      <WrappedPromoBanner />
      <section className="origin-hero">
        <div className="origin-hero-bg" aria-hidden="true"><img src={hero.url} alt="" fetchPriority="high" loading="eager" decoding="async" /></div>
        <div className="container-x origin-hero-grid">
          <div className="origin-hero-copy">
            <Reveal initial={false}>
              <h1 className="origin-title"><span className="origin-title-line"><span>Ideas you</span> <em>can see.</em></span><span className="origin-title-line"><span>Brands you</span> <em>remember.</em></span></h1>
              <p className="origin-lead">From thoughtful graphic design and professional printing to video editing and motion graphics, we turn your ideas into work people notice.</p>
            </Reveal>
            <Reveal initial={false} className="origin-actions">
              <Button asChild size="xl" className="origin-primary-btn"><Link to="/services">Explore our services <ArrowRight /></Link></Button>
              <Button asChild size="xl" variant="outline" className="origin-ghost-btn"><Link to="/work">View our work <ArrowRight /></Link></Button>
            </Reveal>
            <Reveal initial={false} className="mt-4">
              <Link to="/track" search={{ order: "", token: "" }} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-current/80 underline-offset-4 transition-colors hover:text-current hover:underline">
                Already placed an order? Track it here <ArrowRight className="h-4 w-4" />
              </Link>
            </Reveal>
            <Reveal initial={false} className="origin-chips">
              <div className="origin-chip"><span><Palette /></span><div><b>Design with purpose</b><small>Identity, layout & creative</small></div></div>
              <div className="origin-chip"><span><Printer /></span><div><b>Print that delivers</b><small>Business, bulk & large format</small></div></div>
              <div className="origin-chip"><span><Video /></span><div><b>Motion that moves</b><small>Reels, promos & video edits</small></div></div>
            </Reveal>
          </div>

          <Reveal initial={false} className="origin-hero-visual">
            <div className="origin-float origin-float-top"><b><CountUp value={39} suffix="+" /></b><small>Design, print & motion services</small></div>
            <div className="origin-tiles">
              {heroTiles.map((tile) => <div className="origin-tile" key={tile.label}><img src={tile.image} alt={tile.label} /><span>{tile.label}</span></div>)}
            </div>
            <div className="origin-float origin-float-bottom"><b>MUCHERA ORIGIN</b><small>Design · Print · Motion</small></div>
          </Reveal>
        </div>
        <a className="origin-scroll-cue" href="#trusted" aria-label="Scroll to explore"><span /></a>
      </section>

      <ProductMarquee />

      <ConversionOffers />

      <section className="origin-section border-y border-line bg-paper" aria-labelledby="homepage-client-feedback">
        <div className="container-x py-12 sm:py-16">
          <Reveal>
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="origin-eyebrow">CLIENT FEEDBACK / UPWORK</p>
                <h2 id="homepage-client-feedback" className="mt-3 max-w-2xl font-display text-3xl sm:text-4xl">Good work is remembered.</h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">A real client review from Esau's freelance work, shared with its original rating and response.</p>
              </div>
              <a href="https://www.upwork.com/freelancers/~01693ddf17d4f92d84" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline">View Upwork profile <ArrowUpRight className="h-4 w-4" /></a>
            </div>
          </Reveal>
          {(() => {
            const review = upworkReviews.find((item) => item.rating === 4 && item.response);
            const average = upworkReviews.reduce((sum, item) => sum + item.rating, 0) / upworkReviews.length;
            if (!review) return null;
            return <div className="mt-7 grid gap-5 rounded-2xl border border-line bg-background p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold">{review.title}</span>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold" aria-label={`${review.rating} out of 5 stars`}>{review.rating.toFixed(1)} <Star className="h-4 w-4 fill-current text-amber-500" /></span>
                  <span className="text-xs text-muted-foreground">Upwork · {review.period}</span>
                </div>
                {review.quote && <blockquote className="mt-4 max-w-3xl font-display text-lg leading-relaxed">“{review.quote}”</blockquote>}
                {review.response && <div className="mt-4 border-l-2 border-line pl-4"><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Esau's response</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{review.response}</p></div>}
              </div>
              <div className="border-t border-line pt-4 lg:min-w-36 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <p className="text-xs text-muted-foreground">Across {upworkReviews.length} displayed Upwork reviews</p>
                <p className="mt-1 font-display text-3xl">{average.toFixed(1)}<span className="text-base text-muted-foreground"> / 5</span></p>
                <div className="mt-2 flex gap-1 text-amber-500" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < Math.round(average) ? "fill-current" : "opacity-25"}`} />)}</div>
                <Link to="/work" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold underline-offset-4 hover:underline">More client feedback <ArrowRight className="h-3.5 w-3.5" /></Link>
              </div>
            </div>;
          })()}
          <p className="mt-3 text-[11px] text-muted-foreground">Review text and ratings are reproduced from the Upwork feedback shown on our portfolio.</p>
        </div>
      </section>

      <section className="origin-section border-b border-line bg-background" aria-labelledby="homepage-founder">
        <div className="container-x grid gap-6 py-12 sm:grid-cols-[1fr_auto] sm:items-center sm:py-16">
          <Reveal>
            <p className="origin-eyebrow">THE PERSON BEHIND THE STUDIO</p>
            <h2 id="homepage-founder" className="mt-3 font-display text-3xl sm:text-4xl">Meet the founder.</h2>
            <p className="mt-3 text-lg font-semibold">Muchera Modani</p>
            <p className="mt-1 text-sm font-medium tracking-wide text-muted-foreground">Founder &amp; Owner, MUCHERA ORIGIN</p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">An independently founded creative studio bringing design, professional printing and video production together in Nairobi.</p>
            <Link to="/about" className="mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold underline-offset-4 transition-colors hover:underline">Meet the founder <ArrowRight className="h-4 w-4" /></Link>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-line bg-paper-2 font-display text-2xl" aria-label="Muchera Modani initials">MM</div>
          </Reveal>
        </div>
      </section>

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
              <article className="origin-product-card shared-service-card" key={`${product.slug}-${i}`}>
                <ServiceLink service={product} className="origin-product-image shared-service-card__media">
                  <img src={product.image} alt={product.name} loading="lazy" />
                  <span className="shared-service-card__photo-chip">{product.department === "printing" ? "Print" : product.department === "motion" ? "Motion" : "Design"}</span>
                </ServiceLink>
                <div className="origin-product-info shared-service-card__body">
                  <small className="shared-service-card__meta">{product.department === "printing" ? "PRINT" : product.department === "motion" ? "MOTION" : "DESIGN"} <span aria-hidden="true">·</span> {product.department === "printing" ? "Same-day / next-day" : "Timeline agreed"}</small>
                  <h3>{product.name}</h3>
                  <p className="shared-service-card__summary">{product.description}</p>
                  <div className="shared-service-card__footer">
                    <p className="shared-service-card__price">{(() => { const price = priceFor(product.department, product.slug)?.options[0]; return price ? `From KSh ${price.amount.toLocaleString("en-KE")}` : "Request a quote"; })()}</p>
                    <ServiceLink service={product} className="origin-product-quote shared-service-card__button">Explore options <ArrowRight /></ServiceLink>
                  </div>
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
              <Button asChild size="xl" className="origin-cta-button"><Link to="/start-project">Start a project <ArrowUpRight /></Link></Button>
              <Button asChild size="xl" variant="outline" className="origin-cta-outline"><a href={contact.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp Muchera <MessageCircle /></a></Button>
            </div>
          </Reveal>
          <StudioContactDetails compact />
        </div>
      </section>
    </>
  );
}
