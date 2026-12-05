import { ArrowUpRight, Eye } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
import { ServiceLink } from "@/components/site/ServicePage";
import { serviceCatalog, type StudioService } from "@/lib/service-catalog";
import { priceFor } from "@/lib/service-prices";

// Only real catalogue services: names, photos and prices come from the shared records.
const featuredSlugs = [
  "business-card-printing",
  "roll-up-banner-printing",
  "stickers-labels",
  "letterheads",
  "certificates",
  "brochures",
  "flyer-printing",
  "envelopes",
];

const featured = featuredSlugs.flatMap((slug) => {
  const service = serviceCatalog.find((item) => item.slug === slug);
  return service ? [service] : [];
});

const departmentLabel: Record<StudioService["department"], string> = {
  design: "Design",
  printing: "Print",
  motion: "Motion",
};

const css = `
@keyframes pm-rtl { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.pm-viewport { overflow: hidden; -webkit-mask-image: linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent); mask-image: linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent); }
.pm-track { display: flex; width: max-content; animation: pm-rtl 50s linear infinite; }
.pm-viewport:hover .pm-track, .pm-viewport:focus-within .pm-track { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .pm-viewport { overflow-x: auto; -webkit-mask-image: none; mask-image: none; }
  .pm-track { animation: none; }
  .pm-copy-2 { display: none; }
}
`;

function ProductCard({ service, decorative = false }: { service: StudioService; decorative?: boolean }) {
  const price = priceFor(service.department, service.slug)?.options[0];
  const className = "group block w-[16.5rem] shrink-0 overflow-hidden rounded-2xl border border-line bg-paper sm:w-[19rem]";
  const body = (
    <>
      <div className="relative aspect-square overflow-hidden bg-paper-2">
        <img src={service.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        <span className="absolute left-3.5 top-3.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-paper">
          {departmentLabel[service.department]}
        </span>
        <span className="absolute inset-0 grid place-items-center bg-ink/35 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-paper text-ink"><Eye className="h-5 w-5" /></span>
        </span>
      </div>
      <div className="p-5">
        <h3 className="font-display text-xl font-medium">{service.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {price ? `From KES ${price.amount.toLocaleString("en-KE")} / ${price.unit}` : "Request a quote"}
        </p>
        <span className="mt-4 flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper">
          Request a quote <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </>
  );
  if (decorative) return <div className={className} aria-hidden="true">{body}</div>;
  return <ServiceLink service={service} className={className}>{body}</ServiceLink>;
}

export function ProductMarquee() {
  if (featured.length === 0) return null;
  return (
    <section className="section-y overflow-hidden">
      <style>{css}</style>
      <div className="container-x">
        <Reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <SectionLabel>Popular print products</SectionLabel>
            <h2 className="text-headline mt-6">Print the studio makes most.</h2>
          </div>
          <Button asChild variant="brand-outline" size="pill"><Link to="/services">View all services <ArrowUpRight /></Link></Button>
        </Reveal>
      </div>
      <div className="pm-viewport mt-14" role="region" aria-label="Popular print products">
        <div className="pm-track">
          <div className="flex gap-5 pr-5">
            {featured.map((service) => <ProductCard key={service.slug} service={service} />)}
          </div>
          <div className="pm-copy-2 flex gap-5 pr-5">
            {featured.map((service) => <ProductCard key={service.slug} service={service} decorative />)}
          </div>
        </div>
      </div>
    </section>
  );
}
