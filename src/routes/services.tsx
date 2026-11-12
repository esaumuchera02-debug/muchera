import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { services } from "@/lib/site";
import { departments } from "@/lib/departments";
import { ImageReveal, Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
import { ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services — MUCHERA ORIGIN" },
      { name: "description", content: "Graphic design, professional printing and video production by MUCHERA ORIGIN." },
      { property: "og:title", content: "Services — MUCHERA ORIGIN" },
      { property: "og:description", content: "Graphic design, professional printing and video production by MUCHERA ORIGIN." },
    ],
  }),
  component: Outlet,
});

export function ServicesOverview() {
  const images = [departments.design.image, departments.printing.image, departments.motion.image];
  return <section className="container-x section-y"><Reveal><SectionLabel>MUCHERA ORIGIN / Services</SectionLabel><h1 className="mt-8 font-display text-5xl sm:text-7xl">Design. Print. Motion.</h1><p className="mt-8 max-w-xl text-lg text-muted-foreground">Three studios under one roof. Explore the right department for your next idea.</p></Reveal><div className="mt-16 grid gap-10 md:grid-cols-3">{services.map((s,i) => <Reveal key={s.slug} delay={i*.1}><Link to={s.to} className="group block"><ImageReveal src={images[i] ?? departments.design.image} alt={s.name} width={1200} height={1500} className="aspect-[4/5] rounded-lg" /><h2 className="mt-6 flex items-center justify-between gap-3 font-display text-2xl">{s.name}<ArrowUpRight className="h-5 w-5 shrink-0" /></h2><p className="mt-3 text-muted-foreground">{s.desc}</p></Link></Reveal>)}</div></section>;
}
