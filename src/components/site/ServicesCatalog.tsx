import { StudioFaq } from "@/components/site/StudioFaq";
import { ConversionOffers } from "@/components/site/ConversionOffers";
import { useState, type FormEvent } from "react";
import { ArrowRight, MessageCircle, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { catalogGroups, serviceGroup, type CatalogGroup } from "@/lib/catalog-groups";
import { departments } from "@/lib/departments";
import { Reveal } from "./Reveal";
import { serviceCatalog } from "@/lib/service-catalog";
import { contact } from "@/lib/site";
import { ServiceLink } from "./ServicePage";
import { priceFor, referenceServiceOrder, referenceNames, servicePrices } from "@/lib/service-prices";
import { referenceImages } from "@/lib/reference-images";
import { ServicePriceList } from "./ServicePriceList";
import { SectionLabel } from "./SectionLabel";
import { ServiceSearch } from "./ServiceBrowse";
import { matchesService } from "@/lib/service-search";
import { responsiveServiceImage } from "@/lib/service-images";
const wa = (text: string) => `${contact.whatsapp}?text=${encodeURIComponent(text)}`;
export function ServicesCatalog() {
  const [active, setActive] = useState<"All" | CatalogGroup>("All");
  const [query, setQuery] = useState("");
  const matching = serviceCatalog.filter(service => serviceGroup(service) !== "Phone Accessories" && matchesService(service, query));
  const resultCount = matching.filter(service => active === "All" || serviceGroup(service) === active).length;
  const [suggestion, setSuggestion] = useState<{ text: string; service: typeof serviceCatalog[number] | undefined } | null>(null);
  const pageGroups: CatalogGroup[] = ["Graphic Design", "Video & Motion", ...catalogGroups.filter(g=>g!=="Graphic Design" && g!=="Video & Motion" && g!=="Phone Accessories")];
  const [helperError, setHelperError] = useState("");
  function suggest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const job = String(form.get("job") ?? "").trim(); const quantity = Number(form.get("quantity"));
    if (job.length < 3 || job.length > 500 || !Number.isInteger(quantity) || quantity < 1 || quantity > 100000) { setHelperError("Describe the job and enter a quantity from 1 to 100,000."); return; }
    setHelperError(""); const lower = job.toLowerCase();
    const slug = /sticker|label/.test(lower) ? "stickers-labels" : /business card/.test(lower) ? "business-card-printing" : /flyer|poster/.test(lower) ? "flyer-printing" : /brochure/.test(lower) ? "brochures" : /certificate/.test(lower) ? "certificates" : /lamin/.test(lower) ? "lamination" : /photo/.test(lower) ? "photo-printing" : quantity >= 100 ? "bulk-printing" : "document-printing";
    const service = serviceCatalog.find(s => s.department === "printing" && s.slug === slug);
    setSuggestion({ service, text: `Hello Muchera, I need: ${job}\nQuantity: ${quantity}\nColour: ${String(form.get("colour") ?? "Not sure")}\nSuggested service: ${service?.name ?? "Custom printing"}\nPlease confirm options, timing and quotation.` });
  }
  return <div className="catalog-page">
    <section className="catalog-container catalog-hero pb-12 pt-14 sm:pb-16 sm:pt-20"><div className="catalog-hero-copy"><p className="catalog-kicker">MUCHERA ORIGIN / SERVICES</p><h1 className="catalog-title mt-5">Find the right service. Bring your idea to life.</h1></div><div className="catalog-hero-aside"><p className="text-base leading-relaxed text-muted-foreground sm:text-lg">From brand identity and business printing to video editing, explore the services, compare starting prices and tell us what you need.</p><div className="mt-6 flex flex-wrap gap-3"><a href="#catalog-list" className="catalog-primary-link">Explore services <ArrowRight className="h-4 w-4" /></a><Link to="/contact" className="catalog-secondary-link">Request a quote <ArrowRight className="h-4 w-4" /></Link></div><p className="mt-6 text-xs text-muted-foreground">Based in Ngara, Nairobi · Enquiries welcome from across Kenya</p></div></section>
    <div className="sticky top-18 z-30 border-y border-line bg-paper"><div className="catalog-container space-y-2 py-3"><div className="w-full"><ServiceSearch value={query} onChange={setQuery} /></div><div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Service categories">{(["All", ...pageGroups] as const).map(group => <Button key={group} variant={active === group ? "brand" : "ghost"} size="sm" aria-pressed={active === group} onClick={() => setActive(group)} className="h-9 shrink-0 px-3 text-xs">{group}</Button>)}</div></div></div>
    <section className="catalog-studios border-y border-line bg-paper py-12 sm:py-16" aria-labelledby="catalog-studios-heading">
      <div className="catalog-container">
        <Reveal className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="catalog-kicker">THREE CREATIVE DISCIPLINES</p><h2 id="catalog-studios-heading" className="mt-3 max-w-2xl font-display text-3xl leading-tight sm:text-4xl">One studio. <span className="text-service-accent">Three ways to create.</span></h2></div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">Start with the kind of work you need. Explore a studio to see its services, visual direction and project details.</p>
        </Reveal>
        <div className="grid gap-4 md:grid-cols-3">
          {([
            { key: "design", label: "01 / DESIGN STUDIO", to: "/services/design" as const, detail: "Identity, graphic design & digital experiences." },
            { key: "printing", label: "02 / PRINT STUDIO", to: "/services" as const, detail: "Business printing, documents & finishing." },
            { key: "motion", label: "03 / MOTION STUDIO", to: "/services/motion" as const, detail: "Video editing, short-form & motion." },
          ] as const).map((studio, index) => {
            const department = departments[studio.key];
            const total = serviceCatalog.filter(service => service.department === studio.key).length;
            return <Reveal key={studio.key} delay={index * 0.08}>
              <Link to={studio.to} className="catalog-studio-card group relative flex min-h-[12rem] flex-col justify-end overflow-hidden rounded-xl border border-line bg-ink p-6 text-paper sm:min-h-[14rem]">
                <img src={department.image} {...responsiveServiceImage(department.image)} alt={department.alt} width={900} height={1100} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-700 ease-out group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/10" />
                <span className="relative z-10 mb-auto flex items-center justify-between text-[10px] font-semibold tracking-[.18em] text-white/80"><span>{studio.label}</span><span>{String(total).padStart(2, "0")} SERVICES</span></span>
                <span className="relative z-10 block font-display text-3xl leading-tight text-white sm:text-4xl">{department.name}</span>
                <span className="relative z-10 mt-2 flex items-end justify-between gap-4 text-sm text-white/80"><span>{studio.detail}</span><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/50 transition-all duration-300 group-hover:border-service-accent group-hover:bg-service-accent group-hover:text-ink"><ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-45" /></span></span>
              </Link>
            </Reveal>;
          })}
        </div>
      </div>
    </section>
    <section className="border-t border-line bg-paper" aria-labelledby="catalog-brief-heading"><div className="catalog-container flex flex-col justify-between gap-5 py-6 sm:flex-row sm:items-center"><div><h2 id="catalog-brief-heading" className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="h-5 w-5 shrink-0 text-service-accent" />Have an idea, but not a brief?</h2><p className="mt-2 max-w-xl text-sm text-muted-foreground">Find the right studio service and get an AI-drafted project brief. Scope and pricing are confirmed with Muchera.</p></div><Button asChild variant="brand" size="pill" className="h-auto min-h-11 shrink-0 whitespace-normal py-3"><Link to="/contact" hash="project-brief">Draft my project brief <ArrowRight /></Link></Button></div></section>
    <ConversionOffers />
    
    <section id="catalog-list" className="catalog-container scroll-mt-32 pb-12 pt-8"><div className="mb-7 flex flex-col justify-between gap-3 border-b border-line pb-5 sm:flex-row sm:items-end"><div><p className="catalog-kicker">THE SERVICE DIRECTORY</p><h2 className="mt-2 text-2xl font-bold sm:text-3xl">Explore what we create</h2></div><p className="max-w-md text-sm leading-relaxed text-muted-foreground">Filter by category or search for a specific service. Open any service to see details, options and how to enquire.</p></div><p role="status" className="mb-6 text-sm text-muted-foreground">{resultCount} {resultCount === 1 ? "service" : "services"}{query.trim() ? ` matching “${query.trim()}”` : ""}</p>{!resultCount && <div className="py-10"><h2 className="text-xl font-semibold">No matching services</h2><Button variant="brand-outline" className="mt-5" onClick={() => {setQuery("");setActive("All");}}>Clear filters</Button></div>}
      <div className="catalog-groups">{catalogGroups.slice(0,4).filter(group=>(active==="All" || group===active) && matching.some(service=>serviceGroup(service)===group && referenceServiceOrder.includes(service.slug))).map(group=><div key={group} className="catalog-group"><div className="catalog-category-title mb-4 items-center justify-between gap-4"><h2 className="text-lg font-bold">{group}</h2><span className="text-xs text-muted-foreground">{referenceServiceOrder.filter(slug=>{const service=matching.find(s=>s.slug===slug);return service && serviceGroup(service)===group;}).length} services</span></div><div className="catalog-grid">{referenceServiceOrder.map(slug=>matching.find(s=>s.department==="printing" && s.slug===slug)).filter((s): s is typeof serviceCatalog[number]=>s!==undefined && serviceGroup(s)===group).map((service, index)=><Reveal key={service.slug} delay={(index % 6) * 0.045}><CatalogCard service={service} /></Reveal>)}</div></div>)}</div>
      {pageGroups.filter(g=>(active===g || active==="All") && matching.some(s=>serviceGroup(s)===g && !referenceServiceOrder.includes(s.slug))).map(group=><div key={group} className="mt-10"><h2 className="mb-5 text-lg font-bold">{group}</h2><div className="catalog-grid">{matching.filter(s=>serviceGroup(s)===group && !referenceServiceOrder.includes(s.slug)).map((service, index)=><Reveal key={service.slug} delay={(index % 6) * 0.045}><CatalogCard service={service} /></Reveal>)}</div></div>)}
    </section>
    <section id="prices" className="catalog-container scroll-mt-24 pb-14"><p className="text-xs font-bold uppercase tracking-widest text-catalog-accent">Price list</p><h2 className="catalog-section-title mt-2">What does it cost?</h2><p className="mt-4 max-w-2xl text-muted-foreground">Our everyday prices in KES. Bulk service estimates use the page count, print type, paper and binding you select.</p><ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{Object.keys(servicePrices).map(slug=>{const service=serviceCatalog.find(s=>s.department==="printing" && s.slug===slug);return service ? <li key={slug} className="rounded-lg border border-line bg-paper p-5"><ServiceLink service={service} className="block"><h3 className="mb-4 font-bold">{referenceNames[slug] ?? service.name}</h3><ServicePriceList service={service} /></ServiceLink></li> : null;})}</ul><p className="mt-6 text-sm text-muted-foreground">Standard production is usually same-day or next-day at no extra charge. Rush production is within 4 hours for Nairobi orders (+KES 300). Delivery fees are confirmed separately.</p></section>
    <section className="catalog-container py-12"><div className="grid gap-8 rounded-lg border border-line p-6 lg:grid-cols-2"><div><SectionLabel>Printing helper</SectionLabel><h2 className="mt-6 text-2xl font-bold">Not sure what to order? Tell us the job.</h2><p className="mt-6 text-muted-foreground">Options, timing and pricing are confirmed with Muchera.</p></div><form onSubmit={suggest} noValidate className="space-y-5"><div className="space-y-2"><Label htmlFor="job">What do you need?</Label><Textarea id="job" name="job" maxLength={500} className="border-line bg-paper text-foreground" placeholder="e.g. 200 double-sided flyers for an event" /></div><div className="space-y-2"><Label htmlFor="helper-quantity">Quantity</Label><Input id="helper-quantity" name="quantity" type="number" min={1} max={100000} className="h-12 border-line bg-paper text-foreground" /></div><fieldset><legend className="text-sm font-medium">Colour</legend><div className="mt-3 flex flex-wrap gap-4">{["Not sure","Black & white","Colour"].map((c,i)=><label key={c} className="flex items-center gap-2 text-sm"><input type="radio" name="colour" value={c} defaultChecked={i===0} className="accent-current" />{c}</label>)}</div></fieldset>{helperError && <p role="alert" className="text-sm">{helperError}</p>}<Button type="submit" variant="brand" size="xl">Get a suggestion</Button>{suggestion && <div role="status" className="border-t border-line pt-5"><p className="font-display text-xl">Suggested: {suggestion.service?.name ?? "Custom printing"}</p><div className="mt-5 flex flex-wrap gap-3">{suggestion.service && <Button asChild variant="brand-outline" size="pill"><ServiceLink service={suggestion.service}>View service</ServiceLink></Button>}<Button asChild variant="brand" size="pill"><a href={wa(suggestion.text)} target="_blank" rel="noreferrer"><MessageCircle />Send on WhatsApp</a></Button></div></div>}</form></div></section>
    <section className="catalog-container py-14"><SectionLabel>How it works</SectionLabel><h2 className="mt-6 text-2xl font-bold">Order in three simple steps.</h2><ol className="mt-12 grid gap-8 md:grid-cols-3">{[["Send your brief","Share your file, idea, quantity and deadline online or on WhatsApp."],["Review & approve","Muchera confirms the options, timing and quotation before work begins."],["Collect or receive","Collect in Nairobi or request delivery, subject to the quotation."]].map(([title,text],i)=><li key={title} className="border-t border-line py-8"><span className="text-eyebrow text-muted-foreground">Step {i+1}</span><h3 className="mt-5 font-display text-2xl">{title}</h3><p className="mt-3 text-muted-foreground">{text}</p></li>)}</ol><Button asChild variant="brand" size="xl" className="mt-10"><a href={wa("Hello Muchera, I'd like to start an order.")} target="_blank" rel="noreferrer"><MessageCircle />Chat on WhatsApp</a></Button></section>
    <StudioFaq />
  </div>;
}

export function CatalogCard({ service }: { service: typeof serviceCatalog[number] }) {
  const price = priceFor(service.department, service.slug)?.options[0];
  const media = referenceImages[service.slug];
  const amount = price?.amount.toLocaleString("en-KE");
  const displayName = service.department === "printing" ? referenceNames[service.slug] ?? service.name : service.name;
  const quickMessage = `Hello Muchera, I'd like to order ${displayName}. Please guide me through the available options, quantity and final price.`;
  const departmentLabel = service.department === "motion" ? "Motion" : service.department === "design" ? "Design" : "Printing";
  return (
    <article className="catalog-card group flex min-w-0 flex-col overflow-hidden text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-soft)]">
      <ServiceLink service={service} className="relative block aspect-[4/3] overflow-hidden">
        <img src={media?.image ?? service.image} {...responsiveServiceImage(media?.image ?? service.image)} alt={media?.alt ?? service.name} width={1024} height={768} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-col gap-1 rounded-lg border border-white/20 bg-ink/90 px-3 py-2 text-[10px] font-semibold leading-tight text-white shadow-sm backdrop-blur">
          {service.department === "printing" ? <>
            <span>Standard · same-day or next-day</span>
            <span className="font-medium text-white/75">Rush · within 4 hours (+KES 300, Nairobi only)</span>
          </> : "Turnaround · agreed in quote"}
        </span>
      </ServiceLink>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {price && <p className="mb-3 text-2xl font-black leading-none tracking-tight text-foreground sm:text-3xl lg:text-4xl">From <span className="whitespace-nowrap">KSh {service.slug === "bulk-printing" || service.slug === "bulk-photocopying" ? "2" : amount}</span>{(service.slug === "bulk-printing" || service.slug === "bulk-photocopying") && <span className="ml-1 text-sm font-semibold">/ side</span>}</p>}
        <div className="mb-2"><span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{departmentLabel}</span></div>
        <h3 className="text-lg font-bold">{displayName}</h3>
        <p className="mt-2 line-clamp-2 min-h-10 flex-1 text-sm leading-relaxed text-muted-foreground">{service.description}</p>
        <div className="mt-5 flex items-center gap-2">
          <Button asChild variant="brand" className="h-11 min-w-0 flex-1">
            <ServiceLink service={service}>Explore options <ArrowRight className="h-4 w-4" /></ServiceLink>
          </Button>
          <Button asChild variant="outline" size="icon" className="h-11 w-11 shrink-0" aria-label={`Ask about ${displayName} on WhatsApp`} title="Ask on WhatsApp">
            <a href={wa(quickMessage)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /></a>
          </Button>
        </div>
      </div>
    </article>
  );
}
