import { useEffect, useRef, useState } from "react";
import { Clapperboard, Layers, Palette, Printer } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { serviceCatalog } from "@/lib/service-catalog";

function CountUp({ end }: { end: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  // Starts at the real value so server-rendered HTML and no-JS visitors see the number.
  const [value, setValue] = useState(end);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setValue(0);
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min((now - start) / 1800, 1);
        setValue(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [end]);

  return <span ref={ref}>{value.toLocaleString("en-US")}</span>;
}

const count = (department: "design" | "printing" | "motion") => serviceCatalog.filter((s) => s.department === department).length;

// Figures are derived from the live service catalogue, so nothing here is an unverified claim.
const stats = [
  { icon: Layers, value: serviceCatalog.length, label: "Services in the catalogue" },
  { icon: Palette, value: count("design"), label: "Graphic design services" },
  { icon: Printer, value: count("printing"), label: "Printing services" },
  { icon: Clapperboard, value: count("motion"), label: "Video and motion services" },
];

export function StatsBand() {
  return (
    <section className="surface-soft section-y">
      <div className="container-x grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ icon: Icon, value, label }, i) => (
          <Reveal key={label} delay={i * 0.08} className="text-center">
            <div className="mx-auto grid h-[4.5rem] w-[4.5rem] place-items-center rounded-2xl bg-ink text-paper"><Icon className="h-7 w-7" /></div>
            <div className="mt-6 font-display text-6xl tracking-tight lg:text-7xl"><CountUp end={value} /></div>
            <p className="mt-2 text-muted-foreground">{label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
