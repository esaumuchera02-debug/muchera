import { Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";

const studioStats = [
  { value: "03", label: "Creative disciplines", detail: "Design, print and motion" },
  { value: "04", label: "Steps to delivery", detail: "Discover, create, refine, deliver" },
  { value: "01", label: "Nairobi studio", detail: "One considered creative partner" },
];

/** A factual snapshot of the studio, without unverified client or performance claims. */
export function StatsBand() {
  return (
    <section className="surface-dark section-y" aria-labelledby="studio-stats-title">
      <div className="container-x">
        <Reveal>
          <SectionLabel index="05" dark>At a glance</SectionLabel>
          <h2 id="studio-stats-title" className="text-headline mt-6 max-w-2xl">
            A focused studio. <span className="text-silver">A complete creative process.</span>
          </h2>
        </Reveal>
        <div className="mt-14 grid border-t border-line-dark sm:grid-cols-3">
          {studioStats.map((stat, index) => (
            <Reveal
              key={stat.label}
              delay={index * 0.08}
              className="border-b border-line-dark py-8 sm:border-b-0 sm:border-r sm:px-7 sm:first:pl-0 sm:last:border-r-0"
            >
              <p className="font-display text-5xl tracking-[-.06em] text-paper sm:text-6xl">{stat.value}</p>
              <h3 className="mt-4 text-base font-semibold text-paper">{stat.label}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver">{stat.detail}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
