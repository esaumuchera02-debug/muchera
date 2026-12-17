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
      <header className="mt-8 grid items-center gap-8 overflow-hidden rounded-3xl border border-line bg-paper p-5 sm:p-8 lg:grid-cols-[1.1fr_.9fr]">
        <div className="relative z-10">
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-service-accent">MUCHERA ORIGIN / BOOKS & PUBLISHING</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">{isTraining ? "Knowledge, made tangible." : isHymn ? "Every song. One lasting collection." : "A story worth displaying."}</h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">{profile.intro}</p>
          <div className="mt-6 flex flex-wrap gap-2">{profile.useCases.slice(0,3).map(item=><span key={item} className="rounded-full border border-line bg-paper-2 px-3 py-1.5 text-xs font-medium">{item}</span>)}</div>
          <a href="#book-quote-builder" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-paper transition hover:opacity-85">Build your book quote <MessageCircle className="h-4 w-4"/></a>
        </div>
        <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl bg-[#e9e7e1] p-6 sm:min-h-[330px]">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/60 blur-2xl"/>
          <div className="absolute bottom-5 left-5 text-[10px] font-semibold uppercase tracking-[.2em] text-neutral-500">Print · Bind · Preserve</div>
          <div className="relative" style={{perspective:"900px"}}>
            <div className="relative flex h-[220px] w-[158px] flex-col items-center justify-center overflow-hidden rounded-r-md border border-black/20 bg-neutral-950 px-4 text-center text-white shadow-[18px_22px_28px_rgba(0,0,0,.28)] sm:h-[250px] sm:w-[180px]" style={{transform:"rotateY(-18deg) rotateZ(-3deg)",background:isTraining?"linear-gradient(145deg,#343434,#090909)":isHymn?"linear-gradient(145deg,#4b463d,#11100e)":"linear-gradient(145deg,#7b7468,#24221f)"}}>
              <span className="text-[8px] font-semibold uppercase tracking-[.25em] text-white/65">MUCHERA ORIGIN</span>
              <span className="mt-8 font-serif text-2xl leading-tight">{isTraining?"FIELD GUIDE":isHymn?"HYMNS & WORSHIP":"VISUAL STORIES"}</span>
              <span className="mt-3 max-w-[115px] text-[8px] uppercase tracking-[.14em] text-white/65">{isTraining?"Learn · Practise · Apply":isHymn?"A collection for the congregation":"A curated visual edition"}</span>
              <span className="absolute bottom-4 text-[7px] tracking-[.2em] text-white/50">NAIROBI · KENYA</span>
            </div>
            <div className="absolute -left-3 top-1 h-[218px] w-3 border-y border-l border-neutral-400 bg-neutral-300 sm:h-[248px]"/>
          </div>
          <div className="absolute right-4 top-4 rounded-full border border-white/70 bg-white/75 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-700 backdrop-blur">Cover concept</div>
        </div>
      </header>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {(isTraining?[["01","Built for learning","Workbooks and guides that are easy to use during sessions."],["02","Made for your team","Add your organisation identity and course details."],["03","Ready to distribute","Choose practical binding and quantities for each cohort."]]:isHymn?[["01","Your church identity","A cover that carries your congregation or ministry name."],["02","Songs in your order","Arrange hymns, indexes and sections to suit worship."],["03","Made for regular use","Choose a binding that suits handling and storage."]]:[["01","Your visual direction","A considered format for photography, art and storytelling."],["02","Image-led production","Plan paper, colour reproduction and proofing carefully."],["03","A premium keepsake","Explore hardcover and finishing options for display."]]).map(([n,title,desc])=><div key={n} className="rounded-2xl border border-line bg-paper p-4"><span className="text-[10px] font-bold tracking-[.18em] text-service-accent">{n} / BENEFIT</span><h2 className="mt-2 text-sm font-semibold">{title}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">{desc}</p></div>)}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section id="book-quote-builder" className="scroll-mt-24 rounded-2xl border border-line bg-paper p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-paper"><BookOpen className="h-5 w-5"/></span><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-service-accent">Your project / 01</p><h2 className="font-semibold">Configure your book</h2><p className="text-xs text-muted-foreground">Choose your specifications. We will review them and send an itemised quote.</p></div></div>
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
          <div className="rounded-2xl border border-line bg-paper p-5"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-service-accent">Made for</p><h2 className="mt-2 font-semibold">The right format for your purpose.</h2><ul className="mt-4 space-y-3 text-sm text-muted-foreground">{profile.useCases.map(item=><li key={item} className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-service-accent"/>{item}</li>)}</ul></div>
          <div className="rounded-2xl border border-line bg-ink p-5 text-paper"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-paper/60">A clear quote. No guesswork.</p><h2 className="mt-3 text-xl font-semibold">Pricing built around your specification.</h2><p className="mt-2 text-sm leading-6 text-paper/70">Every project is different. We calculate the quote from size, page count, paper, colour coverage, binding, finishing and quantity — then confirm the full amount before production.</p><div className="mt-4 border-t border-paper/15 pt-4 text-xs leading-5 text-paper/65">No hidden production add-ons. Any design, proofing, delivery or rush charges are discussed before you approve the job.</div></div>
          <div className="rounded-2xl border border-line bg-paper p-5"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-service-accent">From proof to print</p><h2 className="mt-2 font-semibold">A simple production process.</h2><ol className="mt-4 space-y-3 text-xs leading-5 text-muted-foreground"><li className="flex gap-3"><b className="text-foreground">01</b><span>Send your brief and artwork.</span></li><li className="flex gap-3"><b className="text-foreground">02</b><span>Review the itemised quote and proof.</span></li><li className="flex gap-3"><b className="text-foreground">03</b><span>Approve the final specifications.</span></li><li className="flex gap-3"><b className="text-foreground">04</b><span>We produce and arrange collection or delivery.</span></li></ol><p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted-foreground">Ngara studio collection · Nairobi delivery arranged separately. Standard production is generally 3–5 business days after proof approval, subject to job complexity.</p></div>
        </aside>
      </div>
    </div>
  </main>;
}
