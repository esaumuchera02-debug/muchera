import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, Code2, Globe2, Layout, MessageCircle, MonitorSmartphone, MousePointer2, PanelsTopLeft, ShoppingBag, Smartphone, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EnquiryForm } from "./EnquiryForm";
import { Reveal } from "./Reveal";
import { SectionLabel } from "./SectionLabel";
import { contact } from "@/lib/site";
import type { StudioService } from "@/lib/service-catalog";
import { priceFor } from "@/lib/service-prices";

const showcaseSlides = [
  { eyebrow: "MADE TO FEEL INSTANT", title: "Speed.", description: "A clear, considered experience that gets visitors to the information they came for.", metric: "01", label: "A smoother first impression", icon: Zap, image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=90", alt: "Modern website analytics dashboard displayed on a desktop screen" },
  { eyebrow: "DESIGNED FOR EVERY SCREEN", title: "Mobile.", description: "Layouts that adapt naturally from a phone in your hand to a wide desktop display.", metric: "02", label: "One experience, every screen", icon: Smartphone, image: "https://images.unsplash.com/photo-1700667282848-994df515c0d7?auto=format&fit=crop&fm=jpg&ixlib=rb-4.1.0&q=85&w=1400", alt: "Smartphone showing a clean mobile interface" },
  { eyebrow: "BUILT AROUND YOUR GOALS", title: "Clarity.", description: "Thoughtful page structure and clear next steps help visitors understand what you offer.", metric: "03", label: "A clearer path to enquire", icon: MousePointer2, image: "https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=1400&q=90", alt: "Web designer planning a modern website layout" },
];

const offers = [
  { icon: PanelsTopLeft, number: "01", title: "Custom Website Design & Development", text: "A site designed around your brand and built around your audience, pages and business goals.", detail: "Brand-matched layouts · Contact forms · Google Maps", image: "https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=1000&q=85", alt: "Website layout displayed on a desktop screen" },
  { icon: ShoppingBag, number: "02", title: "E-commerce & Online Stores", text: "Present products and services in an organised online shop. Ordering and payment features are scoped and confirmed before work begins.", detail: "Product pages · Ordering flow · Payment planning", image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=85", alt: "Customer completing an online payment at a checkout" },
  { icon: Layout, number: "03", title: "Landing Pages & Sales Funnels", text: "Focused pages for a campaign, product or offer, designed around one clear next step for your visitor.", detail: "Lead forms · WhatsApp click-to-chat · Clear calls to action", image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=85", alt: "Analytics dashboard showing website performance charts" },
  { icon: MonitorSmartphone, number: "04", title: "SEO-Optimised & Mobile-First", text: "Responsive pages with clear content structure and technical foundations that help search engines understand your website. Search rankings are not guaranteed.", detail: "Mobile-first layouts · Metadata · Search-friendly structure", image: "https://images.unsplash.com/photo-1432888622747-4eb9a8efeb07?auto=format&fit=crop&w=1000&q=85", alt: "Search analytics and website visibility dashboard for SEO planning" },
  { icon: Code2, number: "05", title: "CMS Integration (WordPress / Headless)", text: "Content management options that help your team update website text, images and products, with platform training scoped to your project.", detail: "WordPress setup · CMS options · Team handover", image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=85", alt: "Developer working on a website from a laptop" },
  { icon: Zap, number: "06", title: "Ongoing Maintenance & Support", text: "Optional post-launch support can be scoped for updates, backups, security checks and fixes, so your website stays current.", detail: "Updates · Backups · Support arrangements", image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=85", alt: "Website monitoring and performance dashboard" },
];

const stages = [
  { number: "01", title: "Brief", text: "We learn about your business, agree the pages and features you need, and prepare a clear quote." },
  { number: "02", title: "Design", text: "You review the layout and visual direction in your brand style before development begins." },
  { number: "03", title: "Build", text: "We develop the agreed pages, add your content and test the experience across phones and browsers." },
  { number: "04", title: "Launch & support", text: "We complete the agreed checks, publish the site and provide the handover and support included in your scope." },
];

export function WebsiteDevelopmentPage({ service }: { service: StudioService }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [selectedOffer, setSelectedOffer] = useState<string | null>(null);
  const [websiteType, setWebsiteType] = useState("");
  const offerWebsiteTypes: Record<string, string> = { "Custom Website Design & Development": "Business website", "E-commerce & Online Stores": "Online store / e-commerce", "Landing Pages & Sales Funnels": "Landing page", "SEO-Optimised & Mobile-First": "SEO-optimised website", "CMS Integration (WordPress / Headless)": "CMS-managed website", "Ongoing Maintenance & Support": "Website maintenance & support" };
  const active = showcaseSlides[activeSlide] ?? showcaseSlides[0];
  if (!active) return null;
  const ActiveIcon = active.icon;
  const whatsapp = `${contact.whatsapp}?text=${encodeURIComponent("Hi Muchera, I'd like to discuss a website design and development project.")}`;
  const websitePrice = priceFor("design", service.slug)?.options[0]?.amount ?? 25000;
  const goToEnquiry = () => document.getElementById("website-enquiry")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return <main className="website-dev-page">
    <section className="wd-hero">
      <div className="container-x">
        <nav className="wd-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span>/</span><Link to="/services">Services</Link><span>/</span><Link to="/services/design">Design Studio</Link><span>/</span><span aria-current="page">Website Design & Development</span>
        </nav>
        <div className="wd-hero-grid">
          <div className="wd-hero-copy">
            <Reveal>
              <SectionLabel>MUCHERA ORIGIN / DIGITAL</SectionLabel>
              <h1>Website design <span>& development.</span></h1><p className="mt-4 inline-flex rounded-full border border-current/15 bg-white/70 px-4 py-2 text-sm font-semibold text-foreground">From KSh {websitePrice.toLocaleString("en-KE")}</p>
              <p className="wd-lead">A website should do more than look good. We design and build responsive digital experiences around your brand, your audience and what you need your website to achieve.</p>
            </Reveal>
            <Reveal delay={0.12}>
              <div className="wd-actions">
                <Button size="xl" className="wd-primary" onClick={goToEnquiry}>Start your website <ArrowUpRight /></Button>
                <a className="wd-text-link" href="#wd-offers">Explore what we build <ArrowDown /></a>
              </div>
              <div className="wd-traits"><span><Check /> Responsive layouts</span><span><Check /> Brand-led design</span><span><Check /> Clear user journeys</span></div>
            </Reveal>
          </div>

          <Reveal delay={0.16} className="wd-showcase-wrap">
            <div className="wd-showcase" aria-label="Website design principles">
              <div className="wd-showcase-top"><span className="wd-window-dots"><i/><i/><i/></span><span className="wd-address"><span/> muchera.co.ke / your-next-site</span><span className="wd-live">DIGITAL</span></div>
              <div className="wd-showcase-content" aria-live="polite">
                <div className="wd-showcase-copy"><span>{active.eyebrow}</span><h2>{active.title}</h2><p>{active.description}</p></div>
                <div className="wd-browser-art">
                  <img className="wd-showcase-photo" src={active.image} alt={active.alt} loading="lazy" decoding="async" />
                  <div className="wd-showcase-photo-shade" />
                  <div className="wd-art-float"><ActiveIcon /><span>{active.label}</span></div>
                </div>
                <div className="wd-showcase-bottom"><span>{active.metric} / 03</span><div className="wd-slide-controls"><button type="button" onClick={() => setActiveSlide((activeSlide + showcaseSlides.length - 1) % showcaseSlides.length)} aria-label="Previous showcase"><ArrowLeft /></button>{showcaseSlides.map((slide, index) => <button key={slide.metric} type="button" className={index === activeSlide ? "is-active" : ""} onClick={() => setActiveSlide(index)} aria-label={`Show ${slide.title} slide`} aria-pressed={index === activeSlide} />)}<button type="button" onClick={() => setActiveSlide((activeSlide + 1) % showcaseSlides.length)} aria-label="Next showcase"><ArrowRight /></button></div></div>
            </div>
            <div className="wd-showcase-caption"><Sparkles /><span>Designed around the way your audience experiences your brand.</span></div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>

    <section className="wd-offers" id="wd-offers">
      <div className="container-x">
        <Reveal className="wd-section-heading"><SectionLabel>WHAT WE OFFER</SectionLabel><h2>From first idea to <span>finished website.</span></h2><p>Every project starts with your goals. We shape the pages, design and functionality around the brief, then confirm the scope before work begins.</p></Reveal>
        <div className="wd-offer-grid">{offers.map((offer, index) => { const Icon = offer.icon; return <Reveal key={offer.number} delay={index * 0.045}><article className="wd-offer-card"><div className="wd-offer-image-wrap"><img className="wd-offer-image" src={offer.image} alt={offer.alt} loading="lazy" decoding="async" /><span className="wd-offer-image-number">{offer.number}</span><span className="wd-offer-image-icon"><Icon /></span></div><div className="wd-offer-card-body"><h3>{offer.title}</h3><p>{offer.text}</p><div className="wd-offer-detail">{offer.detail}</div><Button type="button" size="lg" className="wd-offer-quote" onClick={() => { setSelectedOffer(offer.title); setWebsiteType(offerWebsiteTypes[offer.title] ?? "Other / not sure"); goToEnquiry(); }}>Get a quote <ArrowUpRight /></Button></div></article></Reveal>; })}</div>
      </div>
    </section>

    <section className="wd-process">
      <div className="container-x">
        <Reveal className="wd-section-heading"><SectionLabel>HOW IT WORKS</SectionLabel><h2>A clear process. <span>No guesswork.</span></h2><p>From the first conversation to launch, you know what we are working on and what comes next.</p></Reveal>
        <ol className="wd-stages">{stages.map((stage, index) => <Reveal key={stage.number} delay={index * 0.07}><li className="wd-stage"><span className="wd-stage-number">{stage.number}</span><h3>{stage.title}</h3><p>{stage.text}</p></li></Reveal>)}</ol>
      </div>
    </section>

    <section className="wd-cta">
      <div className="container-x wd-cta-inner">
        <Reveal><SectionLabel dark>HAVE A PROJECT IN MIND?</SectionLabel><h2>Let's build a website <span>that works for your brand.</span></h2><p>Tell us what you want your website to do. Share your brief, required pages and any examples you like, and we’ll help define the right scope.</p></Reveal>
        <Reveal delay={0.12} className="wd-cta-actions"><Button size="xl" className="wd-cta-primary" onClick={goToEnquiry}>Request a website quote <ArrowUpRight /></Button><a href={whatsapp} target="_blank" rel="noopener noreferrer" className="wd-cta-whatsapp"><MessageCircle /> Discuss on WhatsApp</a></Reveal>
      </div>
    </section>

    <section id="website-enquiry" className="wd-enquiry scroll-mt-24">
      <div className="container-x wd-enquiry-grid">
        <div><SectionLabel>START A PROJECT</SectionLabel><h2>Tell us about <span>your website.</span></h2><p>Share the purpose of your site, the pages you need and the features you have in mind. We’ll review the brief and confirm the scope and quotation with you.</p><div className="wd-enquiry-note"><Globe2 /><span>MUCHERA ORIGIN · Ngara, Nairobi, Kenya</span></div></div>
        <div className="wd-enquiry-form">{selectedOffer && <div className="wd-selected-offer"><span>QUOTE REQUEST FOR</span><strong>{selectedOffer}</strong></div>}<EnquiryForm key={service.slug} service={service} initialWebsiteType={websiteType} /></div>
      </div>
    </section>
  </main>;
}
