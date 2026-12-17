import { serviceEditorial } from "@/lib/service-editorial";
import { ServiceDetails } from "./ServiceDetails";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Check, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StudioService } from "@/lib/service-catalog";
import { contact } from "@/lib/site";
import { EnquiryForm } from "./EnquiryForm";
import { PaymentMethods } from "./PaymentMethods";
import { ProtectedOrdering } from "./ProtectedOrdering";
import { priceFor } from "@/lib/service-prices";
import { ServicePriceList } from "./ServicePriceList";

export function CreativeServicePage({ service }: { service: StudioService }) {
  const editorial = serviceEditorial[service.slug];
  const design = service.department === "design";
  const whatsapp = `${contact.whatsapp}?text=${encodeURIComponent(`Hi Muchera, I'd like a quote for ${service.name}.`)}`;
  const price = priceFor(service.department, service.slug);
  const startingPrice = price?.options[0]?.amount;
  const priceLabel = startingPrice !== undefined ? `From KSh ${startingPrice.toLocaleString("en-KE")}` : "Custom quote";
  return <div className="print-page creative-service-page bg-paper-2 pb-40">
    <div className="catalog-container pt-8">
      <nav className="flex flex-wrap gap-2 text-xs text-muted-foreground" aria-label="Breadcrumb"><Link to="/">Home</Link><span>›</span><Link to="/services">Services</Link><span>›</span><Link to={design ? "/services/design" : "/services/motion"}>{design ? "Design Studio" : "Motion Studio"}</Link><span>›</span><span className="text-foreground">{editorial?.[0] ?? service.name}</span></nav>
      <Link to="/services" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-service-accent"><ArrowLeft className="h-4 w-4" />Back to Services</Link>
      <div className="mt-5 grid gap-8 border-b border-line bg-paper md:p-6 lg:grid-cols-[.44fr_.56fr]">
        <aside>
          <img src={service.image} alt={`${service.name} illustrative studio concept`} width={1000} height={1250} className="print-photo w-full rounded-lg object-cover" />
          <p className="mt-2 text-xs text-muted-foreground">Illustrative concept · Not a client project</p>
          <ul className="mt-5 space-y-3">{service.features.map(feature => <li key={feature} className="flex gap-2 text-xs text-muted-foreground"><Check className="h-4 w-4 shrink-0 text-service-accent" />{feature}</li>)}</ul>
          <section aria-label="Project summary" className="mt-7 border-y border-line py-5">
            <h2 className="text-sm font-semibold">Project summary</h2>
            <dl className="mt-4 space-y-3 text-xs"><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Service</dt><dd className="text-right">{service.name}</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Delivery</dt><dd>Digital files</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Schedule</dt><dd>Agreed with your quote</dd></div></dl>
            <div className="mt-5 flex items-end justify-between gap-4 border-t border-line pt-5"><span className="text-sm font-semibold">Starting price</span><strong className="text-lg text-service-accent">{priceLabel}</strong></div>
            {price && <div className="mt-4"><ServicePriceList service={service} /></div>}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Final price depends on scope, deliverables, deadline and revisions. We confirm your exact quote before work begins.</p>
            <div className="mt-5"><PaymentMethods /></div>
          </section>
        </aside>
        <div className="min-w-0 space-y-7 pb-6">
          <header><p className="text-[10px] font-bold uppercase text-service-accent">MUCHERA ORIGIN</p><h1 className="mt-3 text-3xl font-bold leading-tight">{editorial?.[0] ?? service.name}</h1><p className="mt-3 text-lg font-semibold text-service-accent">{priceLabel}</p><p className="mt-4 text-sm leading-relaxed text-muted-foreground">{editorial?.[2] ?? service.description}</p><p className="mt-4 text-xs text-muted-foreground">Send your brief and artwork files in the same WhatsApp chat.</p></header>
          <EnquiryForm key={service.slug} service={service} compact formId="creative-enquiry" />
        </div>
      </div>
      <ProtectedOrdering />
      <ServiceDetails service={service} />
    </div>
    <div className="creative-service-purchase-bar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper p-4"><div className="catalog-container flex flex-wrap items-center justify-between gap-3"><div className="flex w-full justify-between gap-3 sm:w-auto sm:flex-col sm:gap-1"><span className="text-xs text-muted-foreground">Project price</span><strong className="text-lg">{priceLabel}</strong></div><div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto"><Button type="submit" form="creative-enquiry" variant="brand" className="h-auto min-h-12 whitespace-normal">Request a Quote<ArrowUpRight className="h-4 w-4" /></Button><Button asChild variant="brand" className="service-action h-auto min-h-12 whitespace-normal"><a href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />Enquire via WhatsApp</a></Button></div></div></div>
  </div>;
}