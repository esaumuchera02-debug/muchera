import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MessageCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { departments, type DepartmentKey } from "@/lib/departments";
import { contact, services } from "@/lib/site";
import { Reveal, ImageReveal } from "./Reveal";
import { SectionLabel } from "./SectionLabel";
import { serviceCatalog } from "@/lib/service-catalog";
import { ServiceLink } from "./ServicePage";

export function DepartmentPage({ department }: { department: DepartmentKey }) {
  const d = departments[department];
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
    <nav aria-label="Departments" className="border-b border-line">
      <div className="container-x flex flex-wrap gap-x-8 gap-y-3 py-6">{services.map(s => <Link key={s.slug} to={s.to} activeProps={{ className: "text-ink underline underline-offset-8" }} className="text-sm text-muted-foreground transition-colors hover:text-ink">{s.name}</Link>)}</div>
    </nav>
    <section className="section-y container-x">
      <Reveal className="grid gap-8 lg:grid-cols-12"><div className="lg:col-span-4"><SectionLabel>Our approach</SectionLabel></div><p className="max-w-3xl text-xl leading-relaxed text-muted-foreground sm:text-2xl lg:col-span-8">{d.intro}</p></Reveal>
      <Reveal className="mt-20"><SectionLabel>What we do</SectionLabel><h2 className="mt-6 max-w-3xl font-display text-4xl leading-tight sm:text-5xl">{d.serviceHeading}</h2></Reveal>
      <div className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">{d.categories.map((category, i) => <Reveal key={category.name} delay={i * .08} className="border-t border-line pt-6"><span className="text-eyebrow text-muted-foreground">0{i+1} / {category.name}</span><ul className="mt-5">{category.items.map(item => { const service = serviceCatalog.find(s => s.department === department && s.name === item); return <li key={item} className="border-b border-line font-display text-xl">{service ? <ServiceLink service={service} className="flex items-center justify-between gap-4 py-4 transition-colors hover:text-muted-foreground">{item}<ArrowUpRight className="h-4 w-4 shrink-0" /></ServiceLink> : item}</li>; })}</ul></Reveal>)}</div>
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