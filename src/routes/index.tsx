import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageReveal, Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";
import { services } from "@/lib/site";
import hero from "@/assets/hero-composition-color.jpg";
import designImg from "@/assets/design-studio-color.jpg";
import printImg from "@/assets/print-studio-color.jpg";
import motionImg from "@/assets/motion-studio-color.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MUCHERA ORIGIN — We turn ideas into visual experiences" },
      { name: "description", content: "Independent creative studio for graphic design, professional printing and video production. Creativity Without Limits." },
      { property: "og:title", content: "MUCHERA ORIGIN — Creative Studio" },
      { property: "og:description", content: "Graphic design, printing and motion content from an independent creative studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const serviceImages = { design: designImg, print: printImg, motion: motionImg } as const;

const work = [
  { title: "Aura Identity System", cat: "Brand Identity", img: designImg, span: "lg:col-span-7", ratio: "aspect-[4/3]" },
  { title: "Monolith Editorial", cat: "Print", img: printImg, span: "lg:col-span-5", ratio: "aspect-[4/5]" },
  { title: "Better Stories Ahead", cat: "Motion", img: motionImg, span: "lg:col-span-5", ratio: "aspect-[4/5]" },
  { title: "Noir Launch Kit", cat: "Design + Print", img: hero, span: "lg:col-span-7", ratio: "aspect-[4/3]" },
];

const process = [
  { n: "01", t: "Discover", d: "We listen, research and define what success looks like for your idea." },
  { n: "02", t: "Create", d: "Concepts take shape across design, print and motion." },
  { n: "03", t: "Refine", d: "Every detail is tuned until it feels inevitable." },
  { n: "04", t: "Deliver", d: "Final files, printed pieces and edits — on time, ready to launch." },
];

function Home() {
  return (
    <>
      {/* HERO — light */}
      <section className="container-x pb-16 pt-10 lg:pb-24 lg:pt-16">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
              <SectionLabel>Independent Creative Studio</SectionLabel>
            </motion.div>
            <h1 className="text-display mt-8">
              {["We turn ideas", "into visual", "experiences."].map((line, i) => (
                <span key={line} className="block overflow-hidden pb-[0.08em]">
                  <motion.span className="block" initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 1, delay: 0.1 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}>
                    {i === 2 ? <span className="text-silver">{line}</span> : line}
                  </motion.span>
                </span>
              ))}
            </h1>
          </div>
          <Reveal delay={0.4} className="lg:col-span-4 lg:pb-4">
            <p className="max-w-sm text-lg text-muted-foreground">From graphic design to professional printing and video production, we help ideas take shape.</p>
            <div className="mt-8 flex flex-col flex-wrap gap-3 sm:flex-row">
              <Button asChild variant="brand" size="xl"><Link to="/services">Explore Our Services <ArrowRight /></Link></Button>
              <Button asChild variant="brand-outline" size="xl"><Link to="/work">View Our Work</Link></Button>
            </div>
          </Reveal>
        </div>

        <div className="relative mt-14 lg:mt-20">
          <ImageReveal src={hero} alt="Print brochure, business card, camera lens and tablet — design, print and motion" width={1600} height={1200} eager className="aspect-[4/5] rounded-3xl sm:aspect-[16/9] lg:aspect-[21/9]" />
          <div className="absolute inset-x-4 bottom-4 flex flex-wrap gap-2 sm:inset-x-8 sm:bottom-8">
            {["Design", "Print", "Motion"].map((t, i) => (
              <motion.span key={t} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 + i * 0.12 }} className="text-eyebrow rounded-full border border-line-dark bg-ink/60 px-4 py-2 text-paper backdrop-blur-md">
                0{i + 1} — {t}
              </motion.span>
            ))}
          </div>
        </div>
      </section>

      {/* INTRO — dark */}
      <section className="surface-dark section-y">
        <div className="container-x grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-4"><SectionLabel index="01" dark>Studio</SectionLabel></Reveal>
          <div className="lg:col-span-8">
            <Reveal><h2 className="text-headline">Creativity meets purpose.</h2></Reveal>
            <Reveal delay={0.1}>
              <p className="mt-10 max-w-2xl text-xl leading-relaxed text-silver lg:text-2xl">
                MUCHERA ORIGIN is an independent studio where design, print and motion live under one roof. We believe every idea deserves a form that is clear, considered and impossible to ignore.
              </p>
            </Reveal>
            <Reveal delay={0.2} className="mt-16 grid grid-cols-3 gap-6 border-t border-line-dark pt-10">
              {[["3", "Studios"], ["1", "Creative vision"], ["∞", "Possibilities"]].map(([n, l]) => (
                <div key={l}>
                  <div className="font-display text-4xl lg:text-6xl">{n}</div>
                  <div className="mt-2 text-sm text-silver">{l}</div>
                </div>
              ))}
            </Reveal>
          </div>
        </div>
      </section>

      {/* SERVICES — light */}
      <section className="section-y">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <Reveal>
              <SectionLabel index="02">Services</SectionLabel>
              <h2 className="text-headline mt-6 max-w-2xl">Three studios. One standard.</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <Button asChild variant="brand-outline" size="pill"><Link to="/services">All services <ArrowUpRight /></Link></Button>
            </Reveal>
          </div>
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {services.map((s, i) => (
              <Reveal key={s.slug} delay={i * 0.1}>
                <Link to={s.to} className="group block">
                  <ImageReveal src={serviceImages[s.slug]} alt={s.name} width={1200} height={1504} className="aspect-[4/5] rounded-2xl" />
                  <div className="mt-6 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <span className="text-eyebrow text-silver">0{i + 1} / {s.short}</span>
                      <h3 className="mt-2 text-2xl font-medium lg:text-3xl">{s.name}</h3>
                      <p className="mt-3 max-w-xs text-muted-foreground">{s.desc}</p>
                    </div>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 group-hover:bg-ink group-hover:text-paper">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* WORK — soft */}
      <section className="surface-soft section-y">
        <div className="container-x">
          <Reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <SectionLabel index="03">Selected Work</SectionLabel>
              <h2 className="text-headline mt-6">Recent stories.</h2>
            </div>
            <Button asChild variant="brand" size="pill"><Link to="/work">View Our Work <ArrowRight /></Link></Button>
          </Reveal>
          <div className="mt-16 grid gap-x-6 gap-y-14 lg:grid-cols-12">
            {work.map((w, i) => (
              <Reveal key={w.title} delay={(i % 2) * 0.1} className={`${w.span} ${i % 2 === 1 ? "lg:mt-24" : ""}`}>
                <Link to="/work" className="group block">
                  <ImageReveal src={w.img} alt={w.title} width={1200} height={1500} className={`${w.ratio} rounded-2xl`} />
                  <div className="mt-5 flex items-center justify-between gap-4">
                    <h3 className="truncate text-xl font-medium lg:text-2xl">{w.title}</h3>
                    <span className="text-eyebrow shrink-0 rounded-full border border-ink/15 px-3 py-1.5 text-muted-foreground">{w.cat}</span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESS — dark */}
      <section className="surface-dark-2 section-y">
        <div className="container-x">
          <Reveal>
            <SectionLabel index="04" dark>Our Process</SectionLabel>
            <h2 className="text-headline mt-6 max-w-3xl">Discover → Create → Refine → Deliver.</h2>
          </Reveal>
          <div className="mt-16 grid border-t border-line-dark sm:grid-cols-2 lg:grid-cols-4">
            {process.map((p, i) => (
              <Reveal key={p.n} delay={i * 0.1} className="group border-b border-line-dark py-10 sm:pr-8 lg:border-b-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0">
                <span className="text-eyebrow text-silver">{p.n}</span>
                <h3 className="mt-6 text-3xl font-medium transition-transform duration-500 group-hover:translate-x-1">{p.t}</h3>
                <p className="mt-4 text-silver">{p.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA — light */}
      <section className="section-y">
        <Reveal className="container-x text-center">
          <SectionLabel>Start a Project</SectionLabel>
          <h2 className="text-display mx-auto mt-8 max-w-5xl">Have an idea? <span className="text-silver">Let's make it happen.</span></h2>
          <Button asChild variant="brand" size="xl" className="mt-12">
            <Link to="/contact">Start a Project <ArrowUpRight /></Link>
          </Button>
        </Reveal>
      </section>
    </>
  );
}
