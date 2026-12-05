import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, Code2, Globe2, Layout, MessageCircle, MonitorSmartphone, MousePointer2, PanelsTopLeft, ShoppingBag, Smartphone, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EnquiryForm } from "./EnquiryForm";
import { Reveal } from "./Reveal";
import { SectionLabel } from "./SectionLabel";
import { contact } from "@/lib/site";
import type { StudioService } from "@/lib/service-catalog";

const showcaseSlides = [
  { eyebrow: "MADE TO FEEL INSTANT", title: "Speed.", description: "A clear, considered experience that gets visitors to the information they came for.", metric: "01", label: "A smoother first impression", icon: Zap },
  { eyebrow: "DESIGNED FOR EVERY SCREEN", title: "Mobile.", description: "Layouts that adapt naturally from a phone in your hand to a wide desktop display.", metric: "02", label: "One experience, every screen", icon: Smartphone },
  { eyebrow: "BUILT AROUND YOUR GOALS", title: "Clarity.", description: "Thoughtful page structure and clear next steps help visitors understand what you offer.", metric: "03", label: "A clearer path to enquire", icon: MousePointer2 },
];

const offers = [
  { icon: PanelsTopLeft, number: "01", title: "Custom website design", text: "A visual direction and page layout shaped around your brand, audience and objectives.", detail: "Structure · Visual design · Responsive layouts" },
  { icon: Globe2, number: "02", title: "Business websites", text: "A considered online home for your business, services, team and essential information.", detail: "Core pages · Service pages · Contact pathways" },
  { icon: ShoppingBag, number: "03", title: "Online catalogues & stores", text: "Present products or services in an organised format. Any ordering or payment features are scoped and confirmed before work begins.", detail: "Product presentation · Enquiry flow · Feature planning" },
  { icon: Layout, number: "04", title: "Landing pages", text: "Focused pages for a campaign, product, event or specific offer, with one clear action.", detail: "Campaign layout · Clear messaging · Call to action" },
  { icon: MonitorSmartphone, number: "05", title: "Mobile-first development", text: "Responsive page layouts and navigation planned for phones, tablets and desktop screens.", detail: "Responsive behaviour · Navigation · Device testing" },
  { icon: Code2, number: "06", title: "Launch & handover", text: "A final review of the agreed pages and features, followed by launch and a clear handover.", detail: "Final checks · Domain launch · Handover" },
];

const stages = [
  { number: "01", title: "Brief", text: "We discuss your business, audience, goals, required pages and the features you have in mind." },
  { number: "02", title: "Plan & design", text: "We map the page structure and agree on the visual direction before development begins." },
  { number: "03", title: "Build & review", text: "The agreed pages are developed, then reviewed and refined with your feedback." },
  { number: "04", title: "Launch", text: "We complete the agreed checks, publish the site and hand over the finished project." },
];

export function WebsiteDevelopmentPage({ service }: { service: StudioService }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const active = showcaseSlides[activeSlide];
  const ActiveIcon = active.icon;
  const whatsapp = `${contact.whatsapp}?text=${encodeURIComponent("Hi Muchera, I'd like to discuss a website design and development project.")}`;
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
              <h1>Website design <span>& development.</span></h1>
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
                <div className="wd-browser-art" aria-hidden="true">
                  <div className="wd-browser-head"><i/><i/><i/><span/></div>
                  <div className="wd-browser-body">
                    <div className="wd-art-nav"><b>YOUR BRAND</b><span/><span/><span/></div>
                    <div className="wd-art-layout"><div className="wd-art-copy"><i/><b/><b/><span/><span/><em/></div><div className="wd-art-visual"><div/><i/><b/></div></div>
                    <div className="wd-art-foot"><span/><span/><span/></div>
                  </div>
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
        <div className="wd-offer-grid">{offers.map((offer, index) => { const Icon = offer.icon; return <Reveal key={offer.number} delay={index * 0.045}><article className="wd-offer-card"><div className="wd-offer-top"><span>{offer.number}</span><Icon /></div><h3>{offer.title}</h3><p>{offer.text}</p><div className="wd-offer-detail">{offer.detail}</div></article></Reveal>; })}</div>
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
        <div className="wd-enquiry-form"><EnquiryForm key={service.slug} service={service} /></div>
      </div>
    </section>
  </main>;
}
