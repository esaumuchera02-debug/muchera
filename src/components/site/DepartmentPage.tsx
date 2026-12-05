import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MessageCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { departments, type DepartmentKey } from "@/lib/departments";
import { contact } from "@/lib/site";
import { Reveal, ImageReveal } from "./Reveal";
import { SectionLabel } from "./SectionLabel";
import { serviceCatalog } from "@/lib/service-catalog";
import { CatalogCard } from "./ServicesCatalog";
import { useState } from "react";
import { DepartmentTabs, ServiceSearch } from "./ServiceBrowse";
import { matchesService } from "@/lib/service-search";

export function DepartmentPage({ department }: { department: DepartmentKey }) {
  const d = departments[department];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const filtered = query.trim().length > 0 || category !== "All";
  const groups = d.categories.map(group => ({ ...group, services: serviceCatalog.filter(service => service.department === department && group.items.some(item => item === service.name) && matchesService(service, query)) })).filter(group => (category === "All" || category === group.name) && group.services.length > 0);
  const count = groups.reduce((sum, group) => sum + group.services.length, 0);
  const enquiry = `${contact.whatsapp}?text=${encodeURIComponent(`Hello Muchera, I'd like to enquire about ${d.name}.`)}`;
  return <>
    <section className="relative isolate min-h-[460px] overflow-hidden bg-ink text-paper sm:min-h-[560px]">
      <img src={d.image} alt={d.alt} width={1200} height={1500} fetchPriority="high" className="img-mono absolute inset-0 -z-20 h-full w-full object-cover object-center" />
      <div className="absolute inset-0 -z-10 bg-ink/65" />
      <div className="container-x py-10 sm:py-16">
        <Link to="/services" className="inline-flex items-center gap-2 text-sm text-paper/80 hover:text-paper">Services <ArrowRight className="h-3 w-3" /> {d.name}</Link>
        <Reveal className="mt-16 max-w-3xl sm:mt-20">
          <SectionLabel dark index={d.number}>MUCHERA ORIGIN</SectionLabel>
          <h1 className="mt-6 font-display text-5xl leading-none sm:text-7xl lg:text-8xl">{d.name}</h1>
          <p className="mt-6 text-xl text-paper/90 sm:text-2xl">{d.statement}</p>
          <Button asChild variant="brand-light" size="xl" className="mt-8"><a href={enquiry} target="_blank" rel="noreferrer">{d.action}<ArrowUpRight /></a></Button>
        </Reveal>
      </div>
    </section>
    <div className="sticky top-18 z-30 border-b border-line bg-paper"><div className="container-x py-3"><div className="grid min-w-0 gap-2 lg:grid-cols-[1fr_320px] lg:items-center"><DepartmentTabs active={department} /><ServiceSearch value={query} onChange={setQuery} /></div><nav aria-label="Department categories" className="flex gap-2 overflow-x-auto pt-2">{["All", ...d.categories.map(group => group.name)].map(name => <Button key={name} variant={category === name ? "brand" : "ghost"} size="sm" aria-pressed={category === name} className="h-9 shrink-0" onClick={() => { setCategory(name); document.getElementById("department-services")?.scrollIntoView({ behavior: "auto", block: "start" }); }}>{name}</Button>)}</nav></div></div>
    <section className={filtered ? "container-x py-8" : "section-y container-x"}>
      {!filtered && <Reveal className="grid gap-8 lg:grid-cols-12"><div className="lg:col-span-4"><SectionLabel>Our approach</SectionLabel></div><p className="max-w-3xl text-xl leading-relaxed text-muted-foreground sm:text-2xl lg:col-span-8">{d.intro}</p></Reveal>}
      <div id="department-services" className={`${filtered ? "" : "mt-20"} scroll-mt-64`}><SectionLabel>What we do</SectionLabel><h2 className={`mt-6 max-w-3xl font-display leading-tight ${filtered ? "text-2xl sm:text-3xl" : "text-4xl sm:text-5xl"}`}>{filtered ? d.name : d.serviceHeading}</h2><p role="status" className="mt-5 text-sm text-muted-foreground">{count} {count === 1 ? "service" : "services"}{query.trim() ? ` matching “${query.trim()}”` : ""}</p></div>
      {groups.map((group, i) => <div key={group.name} className="mt-14"><h3 className="text-eyebrow text-muted-foreground">0{i+1} / {group.name}</h3><div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{group.services.map((service, index) => <Reveal key={service.slug} delay={(index % 6) * 0.05}><CatalogCard service={service} /></Reveal>)}</div></div>)}
      {!count && <div className="border-b border-line py-12"><h3 className="text-xl font-semibold">No matching services</h3><Button variant="brand-outline" className="mt-5" onClick={() => {setQuery(""); setCategory("All");}}>Clear filters</Button></div>}
      {department === "printing" && !filtered && <div className="mt-16 border-t border-line pt-10"><SectionLabel>Local print enquiries</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">Your print job, from file to finish.</h2><div className="mt-8 grid gap-8 md:grid-cols-3"><div><h3 className="font-display text-xl">Where is Muchera?</h3><p className="mt-3 leading-relaxed text-muted-foreground">We are in {contact.location}. Message us for exact directions and to confirm collection arrangements before visiting.</p></div><div><h3 className="font-display text-xl">Can I send a file from my phone?</h3><p className="mt-3 leading-relaxed text-muted-foreground">Yes. Choose <Link to="/services/printing/$service" params={{ service: "document-printing" }} className="underline underline-offset-4">document printing</Link> for digital files and send your file in the WhatsApp conversation. Include the quantity, colour choice and deadline.</p></div><div><h3 className="font-display text-xl">Do you copy paper originals?</h3><p className="mt-3 leading-relaxed text-muted-foreground">Yes. Choose <Link to="/services/printing/$service" params={{ service: "photocopying" }} className="underline underline-offset-4">photocopying</Link> for everyday copies or <Link to="/services/printing/$service" params={{ service: "bulk-photocopying" }} className="underline underline-offset-4">bulk photocopying</Link> for larger runs. Confirm how to provide the originals before placing your order.</p></div></div></div>}
    </section>
    <section className="surface-soft section-y">
      <div className="container-x">
        <Reveal className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end"><div><SectionLabel>Visual direction</SectionLabel><h2 className="mt-6 font-display text-4xl sm:text-5xl">{department === "motion" ? "Picture the possibilities." : "A closer look."}</h2></div><span className="text-sm text-muted-foreground">Illustrative concepts — not client projects</span></Reveal>
        <div className="mt-12 grid gap-10 md:grid-cols-2">{d.examples.map(example => <Reveal key={example.title}><ImageReveal src={example.image} alt={example.title} width={1200} height={1500} className="aspect-[4/3] rounded-lg" /><div className="mt-5"><h3 className="font-display text-2xl">{example.title}</h3><p className="mt-2 text-sm text-muted-foreground">{example.detail}</p></div></Reveal>)}</div>
        {department === "motion" && <p className="mt-8 text-sm text-muted-foreground">Finished video projects will appear here when available.</p>}
      </div>
    </section>
    <section className="surface-dark section-y"><div className="container-x"><Reveal><SectionLabel dark>{department === "printing" ? "Quality & finishing" : "Capabilities"}</SectionLabel><h2 className="mt-6 max-w-3xl font-display text-4xl sm:text-5xl">{d.capabilityHeading}</h2></Reveal><div className="mt-14 grid gap-10 md:grid-cols-3">{d.capabilities.map((c, i) => <Reveal key={c.title} delay={i*.08} className="border-t border-line-dark pt-6"><span className="text-eyebrow text-silver">0{i+1}</span><h3 className="mt-6 font-display text-2xl">{c.title}</h3><p className="mt-4 leading-relaxed text-silver">{c.text}</p></Reveal>)}</div></div></section>
    <section className="section-y container-x"><Reveal className="flex flex-col justify-between gap-10 lg:flex-row lg:items-end"><div><SectionLabel>Start a project · Nairobi</SectionLabel><h2 className="mt-6 max-w-2xl font-display text-4xl leading-tight sm:text-5xl">{d.cta}</h2></div><div className="flex shrink-0 flex-col items-start gap-5"><Button asChild variant="brand" size="xl" className="h-auto min-h-14 max-w-full whitespace-normal px-6 py-4 text-center"><a href={enquiry} target="_blank" rel="noreferrer"><MessageCircle />Message Muchera on WhatsApp</a></Button><a href={`mailto:${contact.email}`} className="break-all text-sm text-muted-foreground hover:text-ink">{contact.email}</a></div></Reveal></section>
  </>;
}