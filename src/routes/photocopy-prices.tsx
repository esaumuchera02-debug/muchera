import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, MessageCircle, Printer, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { bulkCalculatorRates as r, servicePrices } from "@/lib/service-prices";
import { contact } from "@/lib/site";
import { BulkCalculator } from "@/components/site/BulkCalculator";
import { Reveal } from "@/components/site/Reveal";
import { SectionLabel } from "@/components/site/SectionLabel";

const kes = (n: number) => `KES ${n.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;

export const Route = createFileRoute("/photocopy-prices")({
  staticData: { sitemap: true },
  head: () => pageHead(
    "/photocopy-prices",
    "Photocopy Prices Nairobi | From KSh 5 per Copy",
    "Need affordable photocopying in Nairobi? Get black & white copies from KSh 5 and colour from KSh 10 in Ngara. Compare bulk rates from KSh 4 per side, calculate your order and request a quote.",
    "article",
  ),
  component: PhotocopyPrices,
});

function PhotocopyPrices() {
  const single = servicePrices["photocopying"]?.options ?? [];
  const wa = `${contact.whatsapp}?text=${encodeURIComponent("Hi Muchera, I'd like a photocopy quote.")}`;

  return <>
    <section className="container-x pb-12 pt-10 sm:pb-16 sm:pt-16">
      <Reveal>
        <SectionLabel>Print Studio / Pricing</SectionLabel>
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8"><h1 className="text-display max-w-4xl">Photocopying, with clear prices.</h1></div>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground lg:col-span-4">Everyday and bulk photocopy rates in Ngara, Nairobi. Use the calculator to estimate your job before requesting a final confirmation.</p>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="brand" size="xl"><a href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle />Get a quote</a></Button>
          <Button asChild variant="brand-outline" size="xl"><Link to="/services/printing/$service" params={{ service: "bulk-photocopying" }}>View bulk service <ArrowRight /></Link></Button>
        </div>
      </Reveal>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Reveal className="rounded-2xl border border-line bg-paper p-5"><Printer className="h-5 w-5" /><h2 className="mt-4 font-semibold">Everyday jobs</h2><p className="mt-2 text-sm text-muted-foreground">Straightforward rates for smaller photocopy orders.</p></Reveal>
        <Reveal delay={0.07} className="rounded-2xl border border-line bg-paper p-5"><Truck className="h-5 w-5" /><h2 className="mt-4 font-semibold">Bulk pricing</h2><p className="mt-2 text-sm text-muted-foreground">Lower per-side rates from ${r.minimumPages} total printed sides.</p></Reveal>
        <Reveal delay={0.14} className="rounded-2xl border border-line bg-paper p-5"><Clock3 className="h-5 w-5" /><h2 className="mt-4 font-semibold">Clear turnaround</h2><p className="mt-2 text-sm text-muted-foreground">Standard turnaround is 3 days. Rush and Express are available at an extra fee.</p></Reveal>
      </div>
    </section>

    <section className="surface-soft section-y">
      <div className="container-x grid gap-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-4"><SectionLabel>01 / Everyday rates</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">Small jobs.</h2><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Rates for standard photocopying. The final amount is confirmed when you share the document and quantity.</p></Reveal>
        <Reveal delay={0.1} className="overflow-hidden rounded-2xl border border-line bg-paper lg:col-span-8">
          {single.map((o, i) => <div key={o.label} className={`flex items-center justify-between gap-4 p-5 sm:p-6 ${i ? "border-t border-line" : ""}`}><div><h3 className="font-semibold">{o.label}</h3><p className="mt-1 text-xs text-muted-foreground">Per {o.unit}</p></div><strong className="text-xl tabular-nums">{kes(o.amount)}</strong></div>)}
        </Reveal>
      </div>
    </section>

    <section className="container-x section-y">
      <div className="grid gap-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-4"><SectionLabel>02 / Bulk rates</SectionLabel><h2 className="mt-6 font-display text-3xl sm:text-4xl">More pages. Better rates.</h2><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Bulk pricing starts at ${r.minimumPages} total printed sides. Count each document’s pages × copies; the selected volume tier sets the rate for every printed side, not every physical sheet.</p><div className="mt-6 rounded-xl bg-paper-2 p-5"><p className="text-xs text-muted-foreground">Minimum bulk print charge</p><strong className="mt-1 block text-2xl">{kes(r.minimum)}</strong><p className="mt-2 text-xs text-muted-foreground">Paper upgrades and binding are additional.</p></div></Reveal>
<Reveal delay={0.1} className="overflow-hidden rounded-2xl border border-line lg:col-span-8">
  <div className="overflow-x-auto"><div className="min-w-[680px]">
    <div className="grid grid-cols-[1.2fr_repeat(4,1fr)] bg-ink p-4 text-xs font-semibold text-paper sm:p-5"><span>Total printed sides</span><span>B&W single</span><span>B&W double</span><span>Colour single</span><span>Colour double</span></div>
    {r.tiers.map(tier => <div key={tier.min} className="grid grid-cols-[1.2fr_repeat(4,1fr)] items-center border-t border-line bg-paper p-4 text-sm sm:p-5"><strong>{tier.min.toLocaleString("en-KE")}–{tier.max===Infinity ? "above" : tier.max.toLocaleString("en-KE")}</strong><span className="tabular-nums">{kes(tier.blackWhite.single)}</span><span className="tabular-nums">{kes(tier.blackWhite.double)}</span><span className="tabular-nums">{kes(tier.colour.single)}</span><span className="tabular-nums">{kes(tier.colour.double)}</span></div>)}
  </div></div>
  <p className="border-t border-line bg-paper-2 p-4 text-xs leading-relaxed text-muted-foreground sm:p-5">Example: 300 black & white single-sided printed sides fall in the 200–499 tier: 300 × {kes(r.tiers[0].blackWhite.single)} = {kes(300 * r.tiers[0].blackWhite.single)}.</p>
</Reveal>
      </div>
    </section>

    <section className="surface-soft section-y">
      <div className="container-x">
        <Reveal><SectionLabel>03 / Estimate your order</SectionLabel><h2 className="mt-6 max-w-3xl font-display text-3xl sm:text-5xl">Build your bulk photocopy quote.</h2><p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">Choose your page count, print type, paper and finishing options. Your estimate helps us confirm the job with you before printing.</p></Reveal>
        <div className="mt-10 rounded-2xl border border-line bg-paper p-4 sm:p-8"><BulkCalculator service="Bulk Photocopying" /></div>
      </div>
    </section>

    <section className="container-x section-y">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4"><SectionLabel>04 / Finishing & timing</SectionLabel><h2 className="mt-6 font-display text-3xl">The details that finish the job.</h2></div>
        <div className="space-y-8 lg:col-span-8">
          <Reveal><h3 className="font-semibold">Paper options</h3><ul className="mt-3 grid gap-2 sm:grid-cols-2">{Object.values(r.papers).map(p => <li key={p.name} className="rounded-xl border border-line p-4 text-sm"><span className="font-medium">{p.name}</span><span className="mt-1 block text-muted-foreground">{p.extra[0] === 0 ? "No extra charge" : `+${kes(p.extra[0])} single / +${kes(p.extra[1])} double per printed side`}</span></li>)}</ul></Reveal>
          <Reveal delay={0.08}><h3 className="font-semibold">Binding options</h3><ul className="mt-3 grid gap-2 sm:grid-cols-2">{Object.values(r.bindings).filter(b => b.fee > 0).map(b => <li key={b.name} className="flex justify-between gap-3 rounded-xl border border-line p-4 text-sm"><span>{b.name}{b.maxSheets ? ` · up to ${b.maxSheets} sheets` : ""}</span><strong className="shrink-0">{kes(b.fee)} / copy</strong></li>)}</ul></Reveal>
          <Reveal delay={0.16} className="rounded-2xl border border-line p-5 sm:p-6"><h3 className="font-semibold">Turnaround</h3><ul className="mt-4 space-y-3 text-sm text-muted-foreground"><li className="flex gap-3"><Check className="h-4 w-4 shrink-0 text-foreground" />Standard: 3 days, no extra charge</li><li className="flex gap-3"><Check className="h-4 w-4 shrink-0 text-foreground" />Express: 2 days, +15% (minimum KES 150)</li><li className="flex gap-3"><Check className="h-4 w-4 shrink-0 text-foreground" />Rush: 24 hours, +30% (minimum KES 300, Nairobi only)</li></ul><p className="mt-4 text-xs leading-relaxed text-muted-foreground">Delivery fees and any item not listed here are confirmed on WhatsApp. The final price is confirmed before printing.</p></Reveal>
        </div>
      </div>
      <div className="mt-14 flex flex-col gap-5 rounded-2xl bg-ink p-6 text-paper sm:flex-row sm:items-center sm:justify-between sm:p-8"><div><h2 className="font-display text-2xl sm:text-3xl">Ready to print?</h2><p className="mt-2 text-sm text-paper/70">Send your file and quantity. We'll confirm the final quote.</p></div><Button asChild variant="brand-light" size="xl"><a href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle />Ask on WhatsApp</a></Button></div>
    </section>
  </>;
}
