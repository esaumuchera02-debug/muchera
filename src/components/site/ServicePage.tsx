import { PrintServicePage } from "./PrintServicePage";
import { BulkCalculator } from "./BulkCalculator";
import { CreativeServicePage } from "./CreativeServicePage";
import { printConfigs } from "@/lib/print-configs";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { departments } from "@/lib/departments";
import { serviceCatalog, type StudioService } from "@/lib/service-catalog";
import { priceFor } from "@/lib/service-prices";
import { ServicePriceList } from "./ServicePriceList";
import { EnquiryForm } from "./EnquiryForm";
import { Reveal, ImageReveal } from "./Reveal";
import { SectionLabel } from "./SectionLabel";

export function ServiceLink({ service, children, className }: { service: StudioService; children: React.ReactNode; className?: string }) {
  const params = { service: service.slug };
  if (service.department === "design") return <Link to="/services/design/$service" params={params} className={className}>{children}</Link>;
  if (service.department === "printing") return <Link to="/services/printing/$service" params={params} className={className}>{children}</Link>;
  return <Link to="/services/motion/$service" params={params} className={className}>{children}</Link>;
}

export function ServicePage({ service }: { service: StudioService }) {
  if (service.department === "printing" && printConfigs[service.slug]) return <PrintServicePage key={service.slug} service={service} />;
  if (["design", "motion"].includes(service.department)) return <CreativeServicePage key={`${service.department}-${service.slug}`} service={service} />;
  const price = priceFor(service.department, service.slug);
  const department = departments[service.department];
  const related = serviceCatalog.filter(s => s.department === service.department && s.slug !== service.slug).slice(0, 3);
  const faqs = [{ q: "How is my quotation calculated?", a: service.department === "printing" ? "Your quotation depends on quantity, size, paper, finishing and delivery requirements. Share your specifications so Muchera can confirm availability and price." : "Your quotation depends on the scope, deliverables and deadline. There is no fixed price to select; Muchera reviews your brief before quoting." }, { q: "Can I include reference files?", a: "Yes. Attach artwork, reference images or relevant footage to your enquiry. For larger files, include a shared-file link. Please make sure the studio can access the link." }, { q: service.department === "printing" ? "Can I request delivery?" : "Can I request a particular deadline?", a: service.department === "printing" ? "Choose collection or delivery in your enquiry. Delivery availability and any cost are confirmed as part of the quotation." : "Include your preferred deadline in the brief. Availability and the final schedule are confirmed before work begins." }];
  return <>
    <section className="relative isolate overflow-hidden bg-ink text-paper"><img src={service.image} alt={`${service.name} illustrative studio concept`} width={1200} height={1500} className="img-mono absolute inset-0 -z-20 h-full w-full object-cover" /><div className="absolute inset-0 -z-10 bg-ink/65" /><div className="container-x py-10 sm:py-16"><nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-paper/80"><Link to="/services">Services</Link><ArrowRight className="h-3 w-3" />{service.department === "design" ? <Link to="/services/design">Design Studio</Link> : service.department === "printing" ? <Link to="/services/printing">Print Studio</Link> : <Link to="/services/motion">Motion Studio</Link>}</nav><Reveal className="mt-14 max-w-4xl"><SectionLabel dark>MUCHERA ORIGIN / {department.name}</SectionLabel><h1 className="mt-6 font-display text-4xl leading-tight sm:text-6xl lg:text-7xl">{service.name}</h1><p className="mt-6 max-w-2xl text-lg leading-relaxed text-paper/90">{service.description}</p><Button variant="brand-light" size="xl" className="mt-8" onClick={() => document.getElementById("enquiry")?.scrollIntoView({ behavior: "smooth" })}>Request a Quote <ArrowUpRight /></Button></Reveal></div></section>
    {service.department === "printing" && service.slug === "bulk-photocopy-and-printing" && <div className="container-x"><BulkCalculator service={service.name} /></div>}
    {price && <section className="container-x py-10"><h2 className="mb-5 font-display text-2xl">Prices in KES</h2><div className="max-w-lg"><ServicePriceList service={service} /></div><p className="mt-5 text-sm text-muted-foreground">Rush (24 hrs) and Express (2 days) cost extra; Standard (3 days) is free. Final price is confirmed before we print.</p></section>}
    <section className="container-x section-y"><Reveal className="grid gap-10 lg:grid-cols-2"><div><SectionLabel>Details & specifications</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">A brief built around your needs.</h2><p className="mt-6 max-w-lg leading-relaxed text-muted-foreground">Tell us what you have in mind. The final scope, formats and specifications will be confirmed in your quotation.</p></div><ul className="border-t border-line">{service.features.map((feature,i) => <li key={feature} className="flex gap-5 border-b border-line py-6"><span className="text-eyebrow text-muted-foreground">0{i+1}</span><span className="font-display text-xl">{feature}</span></li>)}</ul></Reveal></section>
    <section className="surface-soft section-y"><div className="container-x"><Reveal><SectionLabel>Related visual concepts</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">A sense of the direction.</h2></Reveal><div className="mt-10 grid gap-8 md:grid-cols-2">{department.examples.map(example => <Reveal key={example.title}><ImageReveal src={example.image} alt={example.title} width={1200} height={1500} className="aspect-[4/3] rounded-lg" /><h3 className="mt-5 font-display text-xl">{example.title}</h3><p className="mt-2 text-sm text-muted-foreground">Illustrative concept · Not a client project</p></Reveal>)}</div></div></section>
    <section className="container-x section-y grid gap-12 lg:grid-cols-12"><div className="lg:col-span-4"><SectionLabel>Good to know</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">Your questions.</h2></div><Accordion type="single" collapsible className="lg:col-span-8">{faqs.map((faq,i) => <AccordionItem key={faq.q} value={String(i)}><AccordionTrigger className="text-left text-base">{faq.q}</AccordionTrigger><AccordionContent className="text-muted-foreground leading-relaxed">{faq.a}</AccordionContent></AccordionItem>)}</Accordion></section>
    <section id="enquiry" className="surface-soft section-y scroll-mt-20"><div className="container-x grid gap-12 lg:grid-cols-12"><div className="lg:col-span-4"><SectionLabel>Start a project</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">Request a Quote.</h2><p className="mt-6 max-w-sm text-muted-foreground">{service.name}<br />MUCHERA ORIGIN · Nairobi</p></div><div className="min-w-0 lg:col-span-8"><EnquiryForm key={`${service.department}-${service.slug}`} service={service} /></div></div></section>
    <section className="container-x py-16"><SectionLabel>More from {department.name}</SectionLabel><div className="mt-8 grid gap-6 sm:grid-cols-3">{related.map(s => <ServiceLink key={s.slug} service={s} className="flex items-start justify-between gap-4 border-t border-line py-5 font-display text-xl">{s.name}<ArrowUpRight className="h-5 w-5 shrink-0" /></ServiceLink>)}</div></section>
  </>;
}