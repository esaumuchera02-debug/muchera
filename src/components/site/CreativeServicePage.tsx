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
  const webDevelopment = service.slug === "website-design-development";
  const departmentLabel = webDevelopment ? "Web Development" : design ? "Design Studio" : "Motion Studio";
  const whatsapp = `${contact.whatsapp}?text=${encodeURIComponent(`Hi Muchera, I'd like a quote for ${service.name}.`)}`;
  const price = priceFor(service.department, service.slug);
  const startingPrice = price?.options[0]?.amount;
  const priceLabel = service.slug === "ugc-video-content" ? "Quote on brief" : startingPrice !== undefined ? `From KSh ${startingPrice.toLocaleString("en-KE")}` : "Custom quote";
  const priceHeading = service.slug === "ugc-video-content" ? "Pricing" : "Starting price";
  return <div className="print-page creative-service-page bg-paper-2 pb-40">
    <div className="catalog-container pt-8">
      <nav className="flex flex-wrap gap-2 text-xs text-muted-foreground" aria-label="Breadcrumb"><Link to="/">Home</Link><span>›</span><Link to="/services">Services</Link><span>›</span><Link to={design ? "/services/design" : "/services/motion"}>{departmentLabel}</Link><span>›</span><span className="text-foreground">{editorial?.[0] ?? service.name}</span></nav>
      <Link to="/services" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-service-accent"><ArrowLeft className="h-4 w-4" />Back to Services</Link>
      <div className="mt-6 grid gap-6 rounded-3xl border border-line bg-paper p-4 shadow-sm sm:p-6 lg:grid-cols-[.38fr_.62fr] lg:items-start">
        <aside className="min-w-0 lg:sticky lg:top-24">
          <img src={service.image} alt={`${service.name} illustrative studio concept`} width={1000} height={1250} className="print-photo aspect-[4/3] w-full rounded-2xl object-cover sm:aspect-[5/4]" />
          <p className="mt-2 text-xs text-muted-foreground">Illustrative concept · Not a client project</p>
          <ul className="mt-5 space-y-3">{service.features.map(feature => <li key={feature} className="flex gap-2 text-xs text-muted-foreground"><Check className="h-4 w-4 shrink-0 text-service-accent" />{feature}</li>)}</ul>
          <section aria-label="Project summary" className="mt-6 rounded-2xl border border-line bg-paper-2 p-5">
            <h2 className="text-sm font-semibold">Project summary</h2>
            <dl className="mt-4 space-y-3 text-xs"><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Service</dt><dd className="text-right">{service.name}</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Delivery</dt><dd>Digital files</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Schedule</dt><dd>Agreed with your quote</dd></div></dl>
            <div className="mt-5 flex items-end justify-between gap-4 border-t border-line pt-5"><span className="text-sm font-semibold">{priceHeading}</span><strong className="text-lg text-service-accent">{priceLabel}</strong></div>
            {price && <div className="mt-4"><ServicePriceList service={service} /></div>}
            <div className="mt-4 space-y-3 border-t border-line pt-4 text-xs leading-relaxed"><p><strong className="block text-foreground">What the starting tier covers</strong><span className="text-muted-foreground">{price?.note ?? service.features.slice(0, 3).join(" · ")}</span></p><p><strong className="block text-foreground">Typical delivery window</strong><span className="text-muted-foreground">Confirmed with your written quote after we review the scope and deadline.</span></p><p><strong className="block text-foreground">Payment protection</strong><span className="text-muted-foreground">No payment is requested until you have reviewed and approved your written quote.</span></p></div>
            <div className="mt-5"><PaymentMethods /></div>
          </section>
        </aside>
        <div className="min-w-0 space-y-6 pb-6">
          <header className="rounded-2xl bg-paper-2 p-5 sm:p-7"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-service-accent/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">Muchera Origin Studio</span><span className="rounded-full border border-line px-3 py-1.5 text-[10px] font-semibold text-muted-foreground">Private project request</span></div><h1 className="mt-5 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-4xl">{editorial?.[0] ?? service.name}</h1><p className="mt-3 text-lg font-semibold text-service-accent">{priceLabel}</p><p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">{editorial?.[2] ?? service.description}</p><div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-service-accent" />Clear written quotation</span><span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-service-accent" />Flexible payment terms</span><span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-service-accent" />Private file submission</span></div></header>
          <div className="rounded-2xl border border-line bg-paper-2 p-3 sm:p-5"><div className="mb-4 flex items-center justify-between gap-3 px-2 pt-2"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">Start your project</p><h2 className="mt-1 font-display text-xl sm:text-2xl">Your project details</h2></div><span className="rounded-full bg-paper px-3 py-1.5 text-[10px] font-semibold text-muted-foreground">No payment yet</span></div><EnquiryForm key={service.slug} service={service} compact formId="creative-enquiry" /></div>
        </div>
      </div>
      <ProtectedOrdering />
      <ServiceDetails service={service} />
    </div>
    <div className="creative-service-purchase-bar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 p-3 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur-xl sm:p-4"><div className="catalog-container flex flex-wrap items-center justify-between gap-3"><div className="flex w-full justify-between gap-3 sm:w-auto sm:flex-col sm:gap-1"><span className="text-xs text-muted-foreground">{service.slug === "ugc-video-content" ? "Pricing · final quote confirmed first" : "Starting price · final quote confirmed first"}</span><strong className="text-lg">{priceLabel}</strong></div><div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto"><Button type="submit" form="creative-enquiry" variant="brand" className="h-auto min-h-12 whitespace-normal">Start your project<ArrowUpRight className="h-4 w-4" /></Button><Button asChild variant="brand" className="service-action h-auto min-h-12 whitespace-normal"><a href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp instead</a></Button></div></div></div>
  </div>;
}