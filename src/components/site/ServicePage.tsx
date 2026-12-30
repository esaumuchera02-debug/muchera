import { serviceEditorial } from "@/lib/service-editorial";
import { ServiceDetails } from "./ServiceDetails";
import { ServiceFaq } from "./ServiceFaq";
import { BookPrintingCalculator } from "./BookPrintingCalculator";
import { SpecialtyBookQuote } from "./SpecialtyBookQuote";
import { PrintServicePage } from "./PrintServicePage";
import { BannerPrintPage } from "./BannerPrintPage";
import { BulkCalculator } from "./BulkCalculator";
import { CreativeServicePage } from "./CreativeServicePage";
import { WebsiteDevelopmentPage } from "./WebsiteDevelopmentPage";
import { printConfigs } from "@/lib/print-configs";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { departments } from "@/lib/departments";
import { type StudioService } from "@/lib/service-catalog";
import { contact } from "@/lib/site";
import { priceFor } from "@/lib/service-prices";
import { ServicePriceList } from "./ServicePriceList";
import { EnquiryForm } from "./EnquiryForm";
import { Reveal, ImageReveal } from "./Reveal";
import { SectionLabel } from "./SectionLabel";
import { ReadyMadePrintBundlesPage } from "./ReadyMadePrintBundlesPage";
import { PaymentMethods } from "./PaymentMethods";

export function ServiceLink({ service, children, className }: { service: StudioService; children: React.ReactNode; className?: string }) {
  const params = { service: service.slug };
  if (service.department === "design" && service.slug === "book-publishing") return <Link to="/publishing" className={className}>{children}</Link>;
  if (service.department === "design") return <Link to="/services/design/$service" params={params} className={className}>{children}</Link>;
  if (service.department === "printing") return <Link to="/services/printing/$service" params={params} className={className}>{children}</Link>;
  return <Link to="/services/motion/$service" params={params} className={className}>{children}</Link>;
}

export function ServicePage({ service }: { service: StudioService }) {
  if (service.department === "printing" && service.slug === "print-bundles-and-packages") return <ReadyMadePrintBundlesPage service={service} />;
  if (service.department === "design" && service.slug === "website-design-development") return <><WebsiteDevelopmentPage key={service.slug} service={service} /><div className="container-x"><ServiceFaq service={service} /></div></>;
  if (service.department === "printing" && service.slug === "book-printing-and-binding") return <><BookPrintingCalculator key={service.slug} service={service} /><div className="container-x"><ServiceFaq service={service} /></div></>;
  if (service.department === "printing" && ["training-manuals", "church-hymn-books-printing", "coffee-table-books"].includes(service.slug)) return <><SpecialtyBookQuote key={service.slug} service={service} /><div className="container-x"><ServiceFaq service={service} /></div></>;
  if (service.department === "printing" && service.slug === "roll-up-banner-printing") return <BannerPrintPage key={service.slug} service={service} />;
  if (service.department === "printing" && printConfigs[service.slug]) return <PrintServicePage key={service.slug} service={service} />;
  if (["design", "motion"].includes(service.department)) return <CreativeServicePage key={`${service.department}-${service.slug}`} service={service} />;
  const price = priceFor(service.department, service.slug);
  const department = departments[service.department];
  const editorial = serviceEditorial[service.slug];
  const banner = service.slug === "roll-up-banner-printing";
  const whatsapp = `${contact.whatsapp}?text=${encodeURIComponent(`Hello Muchera, I would like to order ${service.name} at KSh 8,000 per banner. Please confirm dimensions, artwork, stand requirements, turnaround and delivery.`)}`;
  return <div className="general-service-page">
    <section className="relative isolate overflow-hidden bg-ink text-paper"><img src={service.image} alt={`${service.name} illustrative studio concept`} width={1200} height={1500} className="img-mono absolute inset-0 -z-20 h-full w-full object-cover" /><div className="absolute inset-0 -z-10 bg-ink/65" /><div className="container-x py-10 sm:py-16"><nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-paper/80"><Link to="/">Home</Link><ArrowRight className="h-3 w-3" /><Link to="/services">Services</Link><ArrowRight className="h-3 w-3" />{service.department === "design" ? <Link to="/services/design">Design Studio</Link> : service.department === "printing" ? <Link to="/services/printing">Print Studio</Link> : <Link to="/services/motion">Motion Studio</Link>}</nav><Reveal className="mt-14 max-w-4xl"><SectionLabel dark>MUCHERA ORIGIN / {department.name}</SectionLabel><h1 className="mt-6 font-display text-4xl leading-tight sm:text-6xl lg:text-7xl">{editorial?.[0] ?? service.name}</h1><p className="mt-6 max-w-2xl text-lg leading-relaxed text-paper/90">{editorial?.[2] ?? service.description}</p><Button variant="brand-light" size="xl" className="mt-8" onClick={() => document.getElementById("enquiry")?.scrollIntoView({ behavior: "smooth" })}>Request a Quote <ArrowUpRight /></Button></Reveal></div></section>
    {service.department === "printing" && service.slug === "bulk-photocopy-and-printing" && <div className="container-x"><BulkCalculator service={service.name} /></div>}
    {price && <section className="container-x py-10"><h2 className="mb-5 font-display text-2xl">{banner ? "Roll-Up Banner Printing — KSh 8,000" : "Prices in KES"}</h2><div className="max-w-lg"><ServicePriceList service={service} /></div>{banner && <Button asChild variant="brand" size="pill" className="mt-6 h-auto min-h-11 whitespace-normal"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle />Order a Banner on WhatsApp</a></Button>}<p className="mt-5 text-sm text-muted-foreground">Rush (24 hrs) and Express (2 days) cost extra; Standard (3 days) is free. Final price is confirmed before we print.</p></section>}
    <section className="container-x section-y"><Reveal className="grid gap-10 lg:grid-cols-2"><div><SectionLabel>Details & specifications</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">A brief built around your needs.</h2><p className="mt-6 max-w-lg leading-relaxed text-muted-foreground">Tell us what you have in mind. The final scope, formats and specifications will be confirmed in your quotation.</p></div><ul className="border-t border-line">{service.features.map((feature,i) => <li key={feature} className="flex gap-5 border-b border-line py-6"><span className="text-eyebrow text-muted-foreground">0{i+1}</span><span className="font-display text-xl">{feature}</span></li>)}</ul></Reveal></section>
    <section className="surface-soft section-y"><div className="container-x"><Reveal><SectionLabel>Related visual concepts</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">A sense of the direction.</h2></Reveal><div className="mt-10 grid gap-8 md:grid-cols-2">{department.examples.map(example => <Reveal key={example.title}><ImageReveal src={example.image} alt={example.title} width={1200} height={1500} className="aspect-[4/3] rounded-lg" /><h3 className="mt-5 font-display text-xl">{example.title}</h3><p className="mt-2 text-sm text-muted-foreground">Illustrative concept · Not a client project</p></Reveal>)}</div></div></section>
    <div className="container-x"><ServiceDetails service={service} /><div className="mt-8 border-t border-line pt-6"><PaymentMethods /></div></div>
    <section id="enquiry" className="surface-soft section-y scroll-mt-20"><div className="container-x grid gap-12 lg:grid-cols-12"><div className="lg:col-span-4"><SectionLabel>Start a project</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">Request a Quote.</h2><p className="mt-6 max-w-sm text-muted-foreground">{service.name}<br />MUCHERA ORIGIN · Nairobi</p></div><div className="min-w-0 lg:col-span-8"><EnquiryForm key={`${service.department}-${service.slug}`} service={service} /></div></div></section>
    <div className="general-service-action-bar" aria-label="Quick quote action"><Button type="button" variant="brand" size="xl" className="w-full" onClick={() => document.getElementById("enquiry")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Request a Quote <ArrowUpRight /></Button></div>
  </div>;
}