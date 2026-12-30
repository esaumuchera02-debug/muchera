import { useMemo, useState } from "react";
import { ArrowUpRight, MessageCircle, PackageCheck } from "lucide-react";
import { contact } from "@/lib/site";

const packs = [
  { id: "startup", name: "Startup Identity & Launch Pack", price: 14500, items: ["Logo design", "200 matte-laminated business cards", "Digital letterhead", "Rubber stamp"], quantities: { "Business cards": 200, "Flyers": 0, "Letterheads": 0, "Invoice / receipt books": 0, "Roll-up banners": 0 } },
  { id: "event", name: "Event & Expo Kit", price: 11800, items: ["1 roll-up banner", "150 A5 gloss event flyers", "50 lanyard badges"], quantities: { "Business cards": 0, "Flyers": 150, "Letterheads": 0, "Invoice / receipt books": 0, "Roll-up banners": 1 } },
  { id: "corporate", name: "Corporate Stationery Refill", price: null, items: ["2 carbonless receipt / invoice books", "200 letterheads", "200 presentation folders"], quantities: { "Business cards": 0, "Flyers": 0, "Letterheads": 200, "Invoice / receipt books": 2, "Roll-up banners": 0 } },
] as const;
type PackId = typeof packs[number]["id"];
const fields = ["Business cards", "Flyers", "Letterheads", "Invoice / receipt books", "Roll-up banners"] as const;

export function PrintBundleConfigurator() {
  const [packId, setPackId] = useState<PackId>("startup");
  const [quantities, setQuantities] = useState<Record<string, number>>({ ...packs[0].quantities });
  const [paper, setPaper] = useState("Standard package stock");
  const [sides, setSides] = useState("As included in package");
  const [finish, setFinish] = useState("As included in package");
  const [extras, setExtras] = useState("");
  const [notes, setNotes] = useState("");
  const [fulfilment, setFulfilment] = useState("Collection");
  const [turnaround, setTurnaround] = useState("Standard");
  const pack = packs.find(item => item.id === packId)!;
  const changed = useMemo(() => fields.some(field => quantities[field] !== pack.quantities[field]) || paper !== "Standard package stock" || sides !== "As included in package" || finish !== "As included in package" || Boolean(extras.trim()), [finish, extras, pack, paper, quantities, sides]);
  const quoteRequired = pack.price === null || changed;
  const summary = [
    "Hello Muchera Origin, I'd like to configure a print bundle.",
    `Package: ${pack.name}`,
    ...fields.map(field => `${field}: ${quantities[field]}`),
    `Paper: ${paper}`, `Sides: ${sides}`, `Finish: ${finish}`,
    `Additional inclusions: ${extras || "None"}`,
    `Turnaround: ${turnaround}`, `Fulfilment: ${fulfilment}`,
    `Design / production notes: ${notes || "None"}`,
    `Price indication: ${quoteRequired ? "Quote required" : `KSh ${pack.price!.toLocaleString("en-KE")} (subject to written confirmation)`}`,
    "Please confirm specifications, availability and final price before production.",
  ].join("\n");
  const whatsapp = `${contact.whatsapp}?text=${encodeURIComponent(summary)}`;
  return <section aria-labelledby="bundle-config-title" className="container-x section-y">
    <div className="max-w-3xl"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-service-accent">BUILD YOUR PRINT BUNDLE</p><h2 id="bundle-config-title" className="mt-3 font-display text-3xl sm:text-4xl">Choose a pack. Make it yours.</h2><p className="mt-4 text-sm leading-6 text-muted-foreground">Select a package and adjust the quantities or specifications. Changes that affect production cost are sent for a written quote—no unverified add-on prices.</p></div>
    <div className="mt-8 grid gap-3 md:grid-cols-3">{packs.map(item => <button key={item.id} type="button" onClick={() => { setPackId(item.id); setQuantities({ ...item.quantities }); setPaper("Standard package stock"); setSides("As included in package"); setFinish("As included in package"); setExtras(""); }} aria-pressed={packId === item.id} className={`rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-service-accent ${packId === item.id ? "border-service-accent bg-paper-2" : "border-line bg-paper hover:border-service-accent/50"}`}><span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{item.id === "startup" ? "01 / LAUNCH" : item.id === "event" ? "02 / EVENTS" : "03 / OFFICE"}</span><span className="mt-2 block font-semibold leading-snug">{item.name}</span><span className="mt-3 block text-lg font-bold text-service-accent">{item.price === null ? "Quote required" : `KSh ${item.price.toLocaleString("en-KE")}`}</span><span className="mt-2 block text-xs leading-5 text-muted-foreground">{item.items.join(" · ")}</span></button>)}</div>
    <div className="mt-6 grid gap-8 rounded-2xl border border-line bg-paper p-5 sm:p-7 lg:grid-cols-[1.2fr_.8fr]">
      <div className="space-y-6"><div><h3 className="font-semibold">Adjust quantities</h3><div className="mt-3 grid gap-3 sm:grid-cols-2">{fields.map(field => <label key={field} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-3 text-sm"><span>{field}</span><input type="number" min={0} max={100000} value={quantities[field]} onChange={event => setQuantities(old => ({ ...old, [field]: Math.max(0, Math.min(100000, Number(event.target.value) || 0)) }))} className="h-9 w-24 rounded-lg border border-line bg-paper px-2 text-right tabular-nums" /></label>)}</div></div>
      <div className="grid gap-4 sm:grid-cols-3"><label className="text-xs font-semibold">Paper weight<select value={paper} onChange={e => setPaper(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-line bg-paper px-3 text-sm font-normal"><option>Standard package stock</option><option>Heavier stock</option><option>Premium stock</option><option>Need studio advice</option></select></label><label className="text-xs font-semibold">Sides<select value={sides} onChange={e => setSides(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-line bg-paper px-3 text-sm font-normal"><option>As included in package</option><option>Single-sided</option><option>Double-sided</option></select></label><label className="text-xs font-semibold">Finish<select value={finish} onChange={e => setFinish(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-line bg-paper px-3 text-sm font-normal"><option>As included in package</option><option>Matte lamination</option><option>Gloss lamination</option><option>No lamination</option></select></label></div>
      <label className="block text-xs font-semibold">Add or swap inclusions<textarea value={extras} onChange={e => setExtras(e.target.value)} rows={3} maxLength={1000} placeholder="Tell us what to add, remove or replace…" className="mt-2 w-full rounded-xl border border-line bg-paper p-3 text-sm font-normal" /></label>
      <label className="block text-xs font-semibold">Design notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} maxLength={2000} placeholder="Brand colours, artwork status, sizes or other instructions…" className="mt-2 w-full rounded-xl border border-line bg-paper p-3 text-sm font-normal" /></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold">Turnaround<select value={turnaround} onChange={e => setTurnaround(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-line bg-paper px-3 text-sm font-normal"><option>Standard</option><option>Rush (subject to confirmation)</option></select></label><label className="text-xs font-semibold">Fulfilment<select value={fulfilment} onChange={e => setFulfilment(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-line bg-paper px-3 text-sm font-normal"><option>Collection</option><option>Delivery (quote required)</option></select></label></div></div>
      <aside className="flex flex-col rounded-xl bg-paper-2 p-5"><PackageCheck className="h-5 w-5 text-service-accent" /><p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Your estimate</p><h3 className="mt-2 text-2xl font-bold tracking-tight">{quoteRequired ? "Quote required" : `KSh ${pack.price!.toLocaleString("en-KE")}`}</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">{quoteRequired ? "Your changes affect the package scope. The studio will confirm the revised price before production." : "Base package indication only. Final specifications and delivery are confirmed in writing."}</p><div className="mt-5 border-t border-line pt-4"><p className="text-xs font-semibold">Selected package</p><p className="mt-1 text-sm">{pack.name}</p><p className="mt-3 text-xs leading-5 text-muted-foreground">{fields.filter(field => (quantities[field] ?? 0) > 0).map(field => `${quantities[field] ?? 0} ${field.toLowerCase()}`).join(" · ") || "No quantities selected"}</p></div><a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-xs font-semibold text-paper transition hover:bg-service-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-service-accent"><MessageCircle className="h-4 w-4" /> Send configuration <ArrowUpRight className="h-4 w-4" /></a><a href="#bundle-enquiry" className="mt-3 text-center text-xs font-semibold underline underline-offset-4">Upload artwork / submit a brief</a></aside>
    </div>
  </section>;
}
