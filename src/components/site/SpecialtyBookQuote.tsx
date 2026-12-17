import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, MessageCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { contact } from "@/lib/site";
import type { StudioService } from "@/lib/service-catalog";

type BookKind = "training-manuals" | "church-hymn-books-printing" | "coffee-table-books";
const profiles: Record<BookKind, { intro: string; useCases: string[]; bindings: string[]; papers: string[]; colours: string[]; benchmark: string; benchmarkNote: string }> = {
  "training-manuals": {
    intro: "Branded training manuals, course workbooks, facilitator guides and workshop handouts, prepared for every participant.",
    useCases: ["Corporate training", "NGO & institutional workshops", "School & college workbooks", "Facilitator guides"],
    bindings: ["Wire-O / spiral (opens flat)", "Perfect bound", "Saddle-stitched booklet", "Comb binding"],
    papers: ["80gsm white bond", "80gsm cream book paper", "100gsm premium paper"],
    colours: ["Black & white interior", "Full-colour interior", "Mixed colour pages"],
    benchmark: "KES 350–625 per manual",
    benchmarkNote: "Two public Nairobi benchmarks: Print Knight lists KES 8,300 per 50 sets for a 16-page training pack (KES 166/set); Professor's Cyber lists A4 spiral manuals at KES 350 for 50 pages and KES 625 for 100 pages. Provisional MUCHERA target positioning: about KES 190–200 for a 16-page set, KES 400 for a 50-page A4 spiral manual and KES 720 for a 100-page A4 spiral manual. These are proposed targets, not live checkout prices; validate paper, print, binding, labour and wastage costs first."
  },
  "church-hymn-books-printing": {
    intro: "Hymnals and church songbooks arranged in your preferred order, with a church-branded cover and durable binding for congregational use.",
    useCases: ["Church hymnals", "Choir songbooks", "Worship & praise collections", "Church anniversary songbooks"],
    bindings: ["Perfect bound", "Thread-sewn perfect bound", "Wire-O / spiral", "Hardcover / case bound"],
    papers: ["80gsm white bond", "80gsm cream book paper", "100gsm premium paper"],
    colours: ["Black & white interior", "Full-colour cover + B&W interior", "Full-colour throughout"],
    benchmark: "KES 160 comparable book benchmark",
    benchmarkNote: "A Nairobi competitor lists an A5, 100-page black-and-white book at KES 160 per copy for 100 copies (not a hymn-book-specific rate). Suggested MUCHERA target for a similar basic specification: KES 185–200 per copy, subject to confirming actual costs. Church branding, thread sewing, hardcover and larger page counts must be quoted separately."
  },
  "coffee-table-books": {
    intro: "Premium, image-led books for photography, architecture, hospitality, art, heritage, corporate storytelling and special events.",
    useCases: ["Photography & art collections", "Architecture & interiors", "Corporate heritage & annual editions", "Hospitality, travel & events"],
    bindings: ["Hardcover / case bound", "Thread-sewn hardcover", "Lay-flat premium binding (subject to feasibility)"],
    papers: ["150gsm gloss art paper", "170gsm silk art paper", "200gsm premium art paper", "Custom stock by quotation"],
    colours: ["Full-colour throughout", "Full-colour with selected special finishes"],
    benchmark: "Premium custom quotation",
    benchmarkNote: "No comparable Kenyan competitor publishes a dependable coffee-table-book unit price. Do not price these like ordinary B&W books: full-colour coverage, premium art paper, large format, image proofing and hardcover construction materially change the cost. Price each project after a sample/proof and supplier-cost review."
  }
};
const options = (items: string[]) => items.map(item => <option key={item} value={item}>{item}</option>);
export function SpecialtyBookQuote({ service }: { service: StudioService }) {
  const kind = service.slug as BookKind;
  const profile = profiles[kind];
  const [size, setSize] = useState(kind === "coffee-table-books" ? "A4 landscape" : "A5");
  const [pages, setPages] = useState("64");
  const [paper, setPaper] = useState(profile.papers[0] ?? "");
  const [colour, setColour] = useState(profile.colours[0] ?? "");
  const [binding, setBinding] = useState(profile.bindings[0] ?? "");
  const [copies, setCopies] = useState("50");
  const [cover, setCover] = useState(kind === "coffee-table-books" ? "Hardcover, printed wrap + matte lamination" : "Full-colour 250gsm cover");
  const [deadline, setDeadline] = useState("Standard (3–5 business days after proof approval)");
  const [artwork, setArtwork] = useState("Print-ready PDF supplied");
  const [notes, setNotes] = useState("");
  const [churchName, setChurchName] = useState("");
  const [brandName, setBrandName] = useState("");
  const safePages = Math.max(4, Math.ceil((Number(pages) || 4) / 4) * 4);
  const safeCopies = Math.max(1, Math.min(2500, Math.floor(Number(copies) || 1)));
  const isHymn = kind === "church-hymn-books-printing";
  const isTraining = kind === "training-manuals";
  const orderSummary = useMemo(() => [
    `Service: ${service.name}`, `Size: ${size}`, `Pages per copy: ${safePages}`, `Copies: ${safeCopies}`,
    `Interior: ${colour}`, `Paper: ${paper}`, `Binding: ${binding}`, `Cover: ${cover}`,
    `Turnaround: ${deadline}`, `Artwork: ${artwork}`,
    ...(isHymn ? [`Church name for cover: ${churchName || "To be confirmed"}`] : []),
    ...(isTraining ? [`Organisation / brand: ${brandName || "To be confirmed"}`] : []),
    `Additional details: ${notes || "None"}`,
    "Please provide an itemised quote including production, finishing and delivery/collection."
  ].join("\n"), [service.name,size,safePages,safeCopies,colour,paper,binding,cover,deadline,artwork,isHymn,churchName,isTraining,brandName,notes]);
  const whatsapp = `https://wa.me/${contact.whatsapp.replace(/\D/g,"")}?text=${encodeURIComponent("Hello MUCHERA ORIGIN, please quote this book project:\n\n"+orderSummary)}`;
  return <main className="bg-paper-2 pb-24">
    <div className="catalog-container pt-7">
      <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 text-xs text-muted-foreground"><Link to="/">Home</Link><span>›</span><Link to="/services">Services</Link><span>›</span><Link to="/services/printing">Print Studio</Link><span>›</span><span>{service.name}</span></nav>
      <Link to="/services/printing" className="mt-4 inline-flex items-center gap-2 text-sm text-service-accent"><ArrowLeft className="h-4 w-4"/>Back to Print Studio</Link>
      <header className="mt-7 max-w-3xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-service-accent">MUCHERA ORIGIN / BOOKS & PUBLISHING</p><h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">{service.name}</h1><p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">{profile.intro}</p></header>
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-2xl border border-line bg-paper p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3"><BookOpen className="h-5 w-5 text-service-accent"/><div><h2 className="font-semibold">Build your book specification</h2><p className="text-xs text-muted-foreground">Your selections will be sent with your quote request.</p></div></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium">Finished size<select className="h-11 rounded-lg border border-line bg-paper px-3" value={size} onChange={e=>setSize(e.target.value)}>{options(["A6","A5","B5","A4","A4 landscape","Custom size — confirm with studio"])}</select></label>
            <label className="grid gap-2 text-sm font-medium">Pages per copy<input className="h-11 rounded-lg border border-line bg-paper px-3" type="number" min="4" max="1200" step="4" value={pages} onChange={e=>setPages(e.target.value)}/><span className="text-xs text-muted-foreground">Estimated production extent: {safePages} pages (rounded up to a multiple of 4).</span></label>
            <label className="grid gap-2 text-sm font-medium">Interior paper<select className="h-11 rounded-lg border border-line bg-paper px-3" value={paper} onChange={e=>setPaper(e.target.value)}>{options(profile.papers)}</select></label>
            <label className="grid gap-2 text-sm font-medium">Interior printing<select className="h-11 rounded-lg border border-line bg-paper px-3" value={colour} onChange={e=>setColour(e.target.value)}>{options(profile.colours)}</select></label>
            <label className="grid gap-2 text-sm font-medium">Binding<select className="h-11 rounded-lg border border-line bg-paper px-3" value={binding} onChange={e=>setBinding(e.target.value)}>{options(profile.bindings)}</select></label>
            <label className="grid gap-2 text-sm font-medium">Number of copies<input className="h-11 rounded-lg border border-line bg-paper px-3" type="number" min="1" max="2500" value={copies} onChange={e=>setCopies(e.target.value)}/><span className="text-xs text-muted-foreground">Quote supports 1–2,500 copies; larger runs can be discussed.</span></label>
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">Cover & finishing<input className="h-11 rounded-lg border border-line bg-paper px-3" value={cover} onChange={e=>setCover(e.target.value)}/></label>
            {isHymn && <label className="grid gap-2 text-sm font-medium sm:col-span-2">Church / congregation name for cover<input className="h-11 rounded-lg border border-line bg-paper px-3" value={churchName} onChange={e=>setChurchName(e.target.value)} placeholder="Church name"/></label>}
            {isTraining && <label className="grid gap-2 text-sm font-medium sm:col-span-2">Organisation / training brand<input className="h-11 rounded-lg border border-line bg-paper px-3" value={brandName} onChange={e=>setBrandName(e.target.value)} placeholder="Organisation name"/></label>}
            <label className="grid gap-2 text-sm font-medium">Artwork status<select className="h-11 rounded-lg border border-line bg-paper px-3" value={artwork} onChange={e=>setArtwork(e.target.value)}>{options(["Print-ready PDF supplied","Word / editable file supplied","Need layout or typesetting assistance","Need cover design only","Artwork to follow on WhatsApp"])}</select></label>
            <label className="grid gap-2 text-sm font-medium">Required turnaround<select className="h-11 rounded-lg border border-line bg-paper px-3" value={deadline} onChange={e=>setDeadline(e.target.value)}>{options(["Standard (3–5 business days after proof approval)","Express (subject to feasibility and surcharge)","Flexible / schedule with studio"])}</select></label>
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">Additional instructions<textarea className="min-h-24 rounded-lg border border-line bg-paper p-3" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="For example: page numbering, song sequence, image handling, foil stamping or special cover requirements."/></label>
          </div>
          <div className="mt-6 rounded-xl bg-paper-2 p-4"><h3 className="text-sm font-semibold">Your quote summary</h3><p className="mt-2 whitespace-pre-line text-xs leading-6 text-muted-foreground">{orderSummary}</p></div>
          <Button asChild variant="brand" size="xl" className="mt-6 w-full"><a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle/>Request itemised quote on WhatsApp</a></Button>
        </section>
        <aside className="h-fit space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-line bg-paper p-5"><h2 className="font-semibold">Typical uses</h2><ul className="mt-3 space-y-2 text-sm text-muted-foreground">{profile.useCases.map(item=><li key={item}>• {item}</li>)}</ul></div>
          <div className="rounded-2xl border border-line bg-paper p-5"><p className="text-xs font-bold uppercase tracking-wider text-service-accent">Kenya market pricing reference</p><h2 className="mt-2 text-xl font-bold">{profile.benchmark}</h2><p className="mt-2 text-xs leading-relaxed text-muted-foreground">{profile.benchmarkNote}</p><p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-muted-foreground">These figures are market-positioning guidance only. MUCHERA ORIGIN confirms the actual selling price after checking paper, print method, colour coverage, binding, setup, wastage, labour and delivery. No unverified estimate is charged at checkout.</p></div>
          <div className="rounded-2xl border border-line bg-paper p-5"><h2 className="font-semibold">Collection & delivery</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Collect from the Ngara studio in Nairobi. Nairobi delivery can be arranged and quoted separately. Production starts after artwork and the final proof are approved.</p></div>
        </aside>
      </div>
    </div>
  </main>;
}
