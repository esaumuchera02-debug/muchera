import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EnquiryForm } from "./EnquiryForm";
import { PrintBundleConfigurator } from "./PrintBundleConfigurator";
import { ServiceFaq } from "./ServiceFaq";
import { SectionLabel } from "./SectionLabel";
import type { StudioService } from "@/lib/service-catalog";

export function ReadyMadePrintBundlesPage({ service }: { service: StudioService }) {
  return <main className="general-service-page">
    <section className="relative isolate overflow-hidden bg-ink text-paper">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--service-accent)/.28),transparent_55%)]" />
      <div className="container-x py-12 sm:py-20">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-paper/70"><Link to="/">Home</Link><ArrowRight className="h-3 w-3" /><Link to="/services">Services</Link><ArrowRight className="h-3 w-3" /><Link to="/services/printing">Print Studio</Link><ArrowRight className="h-3 w-3" /><span>Business Bundles</span></nav>
        <div className="mt-14 max-w-4xl">
          <SectionLabel dark>MUCHERA ORIGIN / PRINT STUDIO</SectionLabel>
          <h1 className="mt-6 font-display text-4xl leading-tight sm:text-6xl">Ready-Made Print Solutions &amp; Business Bundles</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-paper/80">A coordinated set of design and print essentials for a new business, a major event or an office refresh. Compare the inclusions, then request a package or a small adjustment.</p>
          <p className="mt-6 text-2xl font-semibold">Packages from KSh 11,800</p>
          <Button asChild variant="brand-light" size="xl" className="mt-8"><a href="#bundles">Compare bundles <ArrowRight /></a></Button>
        </div>
      </div>
    </section>
    <div id="bundles" className="scroll-mt-20"><PrintBundleConfigurator /></div>
    <section className="container-x section-y">
      <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
        <div><SectionLabel>Tailor a package</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">Need a small change?</h2><p className="mt-5 leading-relaxed text-muted-foreground">Tell us which bundle you want and what you would like adjusted—for example, a different flyer quantity, an extra stationery item or a revised finish. We will confirm feasibility, timing and the revised price before payment.</p><a className="mt-6 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4" href="https://wa.me/254769938095" target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />Discuss a bundle on WhatsApp</a></div>
        <div id="bundle-enquiry" className="scroll-mt-24"><EnquiryForm service={service} /></div>
      </div>
    </section>
    <section className="container-x pb-16"><ServiceFaq service={service} /></section>
  </main>;
}
