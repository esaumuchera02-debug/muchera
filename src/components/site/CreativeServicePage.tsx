import { serviceEditorial } from "@/lib/service-editorial";
import { ServiceDetails } from "./ServiceDetails";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";
import type { StudioService } from "@/lib/service-catalog";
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
  const price = priceFor(service.department, service.slug);
  return <div className="print-page creative-service-page bg-paper-2 pb-40">
    <div className="catalog-container pt-8">
      <nav className="flex flex-wrap gap-2 text-xs text-muted-foreground" aria-label="Breadcrumb"><Link to="/">Home</Link><span>›</span><Link to="/services">Services</Link><span>›</span><Link to={design ? "/services/design" : "/services/motion"}>{departmentLabel}</Link><span>›</span><span className="text-foreground">{editorial?.[0] ?? service.name}</span></nav>
      <Link to="/services" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-service-accent"><ArrowLeft className="h-4 w-4" />Back to Services</Link>
      <div className="mt-6 grid gap-6 rounded-3xl border border-line bg-paper p-4 shadow-sm sm:p-6 lg:grid-cols-[.38fr_.62fr] lg:items-start">
        <aside className="order-2 min-w-0 lg:order-1 lg:sticky lg:top-24">
          <img src={service.image} alt={`${service.name} illustrative studio concept`} width={1000} height={1250} className="print-photo aspect-[4/3] w-full rounded-2xl object-cover sm:aspect-[5/4]" />
          <p className="mt-2 text-xs text-muted-foreground">Illustrative concept · Not a client project</p>
          <ul className="mt-5 space-y-3">{service.features.map(feature => <li key={feature} className="flex gap-2 text-xs text-muted-foreground"><Check className="h-4 w-4 shrink-0 text-service-accent" />{feature}</li>)}</ul>
          <section aria-label="Project summary" className="mt-6 rounded-2xl border border-line bg-paper-2 p-5">
            <h2 className="text-sm font-semibold">Project summary</h2>
            <dl className="mt-4 space-y-3 text-xs"><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Service</dt><dd className="text-right">{service.name}</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Delivery</dt><dd>Digital files</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Schedule</dt><dd>Agreed with your quote</dd></div></dl>
            
            {price && <div className="mt-4"><ServicePriceList service={service} /></div>}
            <div className="mt-4 space-y-3 border-t border-line pt-4 text-xs leading-relaxed"><p><strong className="block text-foreground">What the starting tier covers</strong><span className="text-muted-foreground">{price?.note ?? service.features.slice(0, 3).join(" · ")}</span></p><p><strong className="block text-foreground">Typical delivery window</strong><span className="text-muted-foreground">Confirmed with your written quote after we review the scope and deadline.</span></p><p><strong className="block text-foreground">Payment protection</strong><span className="text-muted-foreground">No payment is requested until you have reviewed and approved your written quote.</span></p></div>
            <div className="mt-5"><PaymentMethods /></div>
          </section>
        </aside>
        <div className="order-1 min-w-0 space-y-6 pb-6 lg:order-2">

          <div className="rounded-2xl border border-line bg-paper-2 p-3 sm:p-5"><div className="mb-4 flex items-start justify-between gap-3 px-2 pt-2"><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">Project enquiry</p><h1 className="mt-1 font-display text-xl font-semibold sm:text-2xl">{editorial?.[0] ?? service.name}</h1></div><span className="shrink-0 rounded-full bg-paper px-3 py-1.5 text-[10px] font-semibold text-muted-foreground">No payment yet</span></div><EnquiryForm key={service.slug} service={service} compact formId="creative-enquiry" /></div>
        </div>
      </div>
      <ProtectedOrdering />
      <ServiceDetails service={service} />
    </div>
  </div>;
}
