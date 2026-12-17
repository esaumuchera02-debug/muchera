import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, MessageCircle, Minus, Plus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bulkEstimate, bulkPageCount, bulkQuote, bulkWhatsApp, type BulkJob } from "@/lib/bulk-calculator";
import type { BulkSelection } from "@/lib/bulk-order";
import { bulkCalculatorRates as rates, bulkRate } from "@/lib/service-prices";

const initialJob: BulkJob = { documents: [{ pages: 200, copies: 1 }], colour: "bw", paper: "white80", binding: "none", size: "A4", notes: "" };
const steps = ["Pages & copies", "Print setup", "Finishing", "Your price"];
const money = (amount: number) => `KES ${amount.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;
function Option({ selected, title, detail, onClick }: { selected: boolean; title: string; detail?: string; onClick: () => void }) {
  return <Button type="button" variant="outline" aria-pressed={selected} onClick={onClick} className={`h-auto min-h-20 justify-between gap-2 whitespace-normal rounded-lg p-4 text-left ${selected ? "border-service-accent bg-service-tint ring-1 ring-service-accent" : "bg-paper"}`}><span>{title}{detail && <span className="mt-1 block text-xs font-normal text-muted-foreground">{detail}</span>}</span>{selected && <Check className="h-4 w-4 shrink-0 text-service-accent" />}</Button>;
}
export function BulkCalculator({ service, onSelectionChange, artworkPreview }: { service: string; onSelectionChange?: (selection: BulkSelection | null) => void; artworkPreview?: { url: string; name: string; type: string } | null }) {
  const isPhotocopy = service.toLowerCase().includes("photocopy");
  const unitLabel = isPhotocopy ? "photocopied sides" : "printed sides";
  const [job, setJobState] = useState<BulkJob>(initialJob);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [copied, setCopied] = useState<number | null>(null);
  const [copyError, setCopyError] = useState("");
  const [previewPage, setPreviewPage] = useState(1);
  const [selectedSides, setSelectedSides] = useState<1 | 2 | null>(null);
  const pageCount = bulkPageCount(job);
  const result = bulkEstimate(job, 1);
  const singleEstimate = bulkEstimate(job, 1);
  const doubleEstimate = bulkEstimate(job, 2);
  const pricingVolume = pageCount ?? rates.minimumPages;
  const currentBwSingle = bulkRate(pricingVolume, "bw", 1);
  const currentBwDouble = bulkRate(pricingVolume, "bw", 2);
  const currentColourSingle = bulkRate(pricingVolume, "colour", 1);
  const currentColourDouble = bulkRate(pricingVolume, "colour", 2);
  const currentTier = rates.tiers.find(tier => pricingVolume >= tier.min && pricingVolume <= tier.max) ?? rates.tiers[0];
  const volumeValid = pageCount !== null && pageCount >= rates.minimumPages;
  const isA3 = job.size === "A3";
  const go = (next: number) => { setStep(next); setReached(prev => Math.max(prev, next)); };
  const setJob = (next: BulkJob | ((previous: BulkJob) => BulkJob)) => {
    setJobState(next);
    setCopied(null);
    setCopyError("");
    onSelectionChange?.(null);
  };
  const changeDocument = (index: number, key: "pages" | "copies", value: number) => { const safeValue = Number.isSafeInteger(value) ? Math.min(100000, Math.max(0, value)) : 0; setJob(prev => ({ ...prev, documents: prev.documents.map((d, i) => i === index ? { ...d, [key]: safeValue } : d) })); };
  const choose = (sides: 1 | 2) => {
    setSelectedSides(sides);
    onSelectionChange?.({ job, sides });
    if (onSelectionChange) document.getElementById("bulk-order-details")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const copy = async (sides: 1 | 2) => {
    const quote = bulkQuote(job, sides, service);
    if (!quote) return;
    try { await navigator.clipboard.writeText(quote); setCopied(sides); setCopyError(""); }
    catch { setCopyError("Could not copy the quote. You can send it on WhatsApp instead."); }
  };
  return <section id="pl-calculator" aria-label={isPhotocopy ? "Bulk photocopying price calculator" : "Bulk printing price calculator"} className="scroll-mt-24 border-t border-line bg-paper py-10 text-foreground">
    <div className="mx-auto max-w-6xl">
      <header><p className="text-[10px] font-bold uppercase tracking-[.18em] text-service-accent">Interactive print studio</p><h2 className="mt-2 text-2xl font-semibold">Build your bulk {isPhotocopy ? "photocopy" : "print"} job</h2><p className="mt-2 text-sm text-muted-foreground">Add each document separately. Your page count, print setup and estimate update as you go.</p><p className="mt-2 text-xs text-muted-foreground">{job.documents.length} {job.documents.length === 1 ? "document" : "documents"} · {pageCount?.toLocaleString("en-KE") ?? "—"} total {unitLabel}</p></header>
      {(() => {
        const physicalSheets = Math.ceil((pageCount ?? 0) / (selectedSides ?? 1));
        const sheetThickness = job.paper === "glossy150" ? 0.18 : job.paper === "white100" ? 0.13 : 0.10;
        const thicknessMm = physicalSheets * sheetThickness;
        const visibleLayers = Math.min(14, Math.max(3, Math.ceil(Math.log2(physicalSheets + 1) * 2)));
        const paperTone = job.paper === "cream80" ? "#f2e6c9" : "#fff";
        const finishName = rates.bindings[job.binding].name;
        return <div className="relative sm:sticky sm:top-16 z-30 -mx-1 rounded-2xl border border-service-accent/30 bg-paper/95 p-3 shadow-xl backdrop-blur supports-[backdrop-filter]:bg-paper/90 sm:top-16 sm:mx-0 sm:p-5" aria-label="Live 3D print finish preview">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-service-accent">Live print finish preview</p><p className="mt-1 text-xs text-muted-foreground">Your paper stack changes as you configure the job.</p></div>
            <span className="rounded-full border border-line bg-paper-2 px-2.5 py-1 text-[10px] font-semibold">{job.size} · {job.colour === "bw" ? "B&W" : "Full colour"}</span>
          </div>
          <div className="mt-3 grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.9fr)] sm:gap-5">
            <div className="relative flex h-36 items-center justify-center overflow-hidden rounded-xl border border-line bg-gradient-to-br from-paper-2 via-paper to-paper-2 sm:h-52" style={{ perspective: "800px" }}>
              <div className="absolute bottom-3 left-1/2 h-4 w-36 -translate-x-1/2 rounded-[50%] bg-black/10 blur-md" />
              <div className="relative h-28 w-20 sm:h-36 sm:w-28" style={{ transformStyle: "preserve-3d", transform: "rotateY(-22deg) rotateX(7deg)" }}>
                {Array.from({length: visibleLayers}, (_, index) => <div key={index} className="absolute inset-0 rounded-[2px] border border-black/10 shadow-sm" style={{ background: index === visibleLayers - 1 ? "#e7e7e7" : paperTone, transform: `translateZ(-${index * 1.35}px) translate(${index * 0.8}px, ${index * 0.8}px)`, boxShadow: "1px 2px 2px rgba(0,0,0,.08)" }} />)}
                <div className="absolute inset-0 overflow-hidden rounded-[2px] border border-black/15 p-3 shadow-lg" style={{ background: job.paper === "glossy150" ? "linear-gradient(135deg,#fff 0%,#f8fafc 58%,#e0f2fe 100%)" : paperTone, transform: "translateZ(2px)" }}>
                  {artworkPreview?.type.startsWith("image/") ? <img src={artworkPreview.url} alt={artworkPreview.name} className="h-full w-full object-contain" /> : <><div className={`h-2 w-3/4 rounded-sm ${job.colour === "colour" ? "bg-gradient-to-r from-sky-500 via-fuchsia-500 to-amber-400" : "bg-neutral-800"}`} /><div className="mt-3 h-1 w-1/2 rounded bg-neutral-300" /><div className="mt-1 h-1 w-4/5 rounded bg-neutral-200" />{job.colour === "colour" ? <div className="mt-3 grid grid-cols-2 gap-1.5"><div className="h-7 rounded-sm bg-sky-100" /><div className="h-7 rounded-sm bg-amber-100" /></div> : <div className="mt-3 h-7 rounded-sm bg-neutral-100" />}<div className="mt-3 space-y-1.5">{[0,1,2,3,4].map(line=><div key={line} className="h-[2px] rounded-full bg-neutral-300" style={{width: line===2 ? "68%" : line===4 ? "55%" : "92%"}} />)}</div><span className="absolute bottom-2 right-2 text-[7px] font-semibold text-neutral-500">{job.size}</span></>}
                </div>
                {job.binding === "spiral" && <div className="absolute -left-2 top-1 bottom-1 z-20 flex flex-col justify-around" style={{transform:"translateZ(5px)"}}>{Array.from({length:9},(_,i)=><span key={i} className="h-2 w-3 rounded-full border-2 border-slate-500 bg-transparent shadow-sm" />)}</div>}
                {job.binding === "tape" && <div className="absolute -left-1 top-0 bottom-0 z-20 w-3 border-r border-black/20 bg-gradient-to-r from-slate-700 to-slate-500 shadow-md" style={{transform:"translateZ(5px)"}} />}
                {job.binding === "thread" && <div className="absolute -left-1 top-2 bottom-2 z-20 w-1 border-l-2 border-dashed border-amber-800" style={{transform:"translateZ(6px)"}} />}
                {(job.binding === "staple" || job.binding === "stapled") && <div className="absolute left-2 top-2 z-20 h-1.5 w-4 -rotate-45 rounded-sm border border-slate-400 bg-slate-200 shadow" style={{transform:"translateZ(7px) rotate(-45deg)"}} />}
              </div>
              {artworkPreview?.type === "application/pdf" && <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded-full bg-paper/95 px-2 py-1 shadow"><button type="button" aria-label="Previous PDF page" disabled={previewPage<=1} onClick={()=>setPreviewPage(page=>Math.max(1,page-1))} className="text-[10px] font-semibold disabled:opacity-40">‹</button><span className="text-[9px]">PDF · page {previewPage}</span><button type="button" aria-label="Next PDF page" onClick={()=>setPreviewPage(page=>page+1)} className="text-[10px] font-semibold">›</button></div>}
              {artworkPreview && !artworkPreview.type.startsWith("image/") && artworkPreview.type !== "application/pdf" && <span className="absolute bottom-2 right-2 rounded bg-paper/90 px-2 py-1 text-[9px] font-semibold">{artworkPreview.name.split(".").pop()?.toUpperCase()} artwork</span>}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{artworkPreview?.name ?? (isPhotocopy ? "Your copy job" : "Your print job")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{rates.papers[job.paper].name} · {finishName}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-relaxed text-muted-foreground sm:mt-3 sm:gap-x-3 sm:text-xs">
                <span>{(pageCount ?? 0).toLocaleString("en-KE")} sides</span><span aria-hidden="true">·</span>
                <span>{physicalSheets.toLocaleString("en-KE")} sheets</span><span aria-hidden="true">·</span>
                <span>{thicknessMm.toFixed(1)} mm stack</span><span aria-hidden="true">·</span>
                <span>{selectedSides === 2 ? "Double-sided" : "Single-sided"}</span>
              </div>
            </div>
          </div>
        </div>;
      })()}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px]"><div className="min-w-0 space-y-6"><nav aria-label="Calculator steps" className="grid grid-cols-2 gap-2 sm:grid-cols-4">{steps.map((label, index) => <Button key={label} type="button" variant="ghost" disabled={index > reached} aria-current={step === index ? "step" : undefined} onClick={() => go(index)} className={`h-auto min-h-12 justify-start whitespace-normal rounded-none border-b-2 text-xs ${step === index ? "border-service-accent text-service-accent" : "border-line text-muted-foreground"}`}>{index + 1}. {label}</Button>)}</nav>
      {step === 0 && <div className="space-y-5"><div><h3 className="text-lg font-semibold">Your documents</h3><p className="mt-1 text-sm text-muted-foreground">Bulk pricing starts at {rates.minimumPages.toLocaleString("en-KE")} total printed sides, including all document copies.</p></div>
        <div className="rounded-xl border border-line bg-paper-2 p-4"><div className="flex items-center justify-between gap-3"><label htmlFor="bulk-volume-slider" className="text-sm font-semibold">Quick volume adjustment · first document</label><span className="text-xs font-semibold text-service-accent">{pageCount?.toLocaleString("en-KE") ?? "—"} pages</span></div><input id="bulk-volume-slider" type="range" min={1} max={2000} step={1} value={job.documents[0]?.pages ?? 1} onChange={event => changeDocument(0, "pages", Number(event.target.value))} className="mt-3 w-full accent-current" /><p className="mt-1 text-[11px] text-muted-foreground">Adjust pages per copy. The total updates across every document and copy.</p></div>
        {job.documents.map((document, index) => <div key={index} className="rounded-xl border border-line bg-paper p-4"><div className="mb-3 flex items-center justify-between"><h4 className="text-sm font-semibold">{job.documents.length === 1 ? "Your document" : `Document ${index + 1}`}</h4>{job.documents.length > 1 && <Button variant="ghost" size="icon" title="Remove document" aria-label={`Remove document ${index + 1}`} onClick={() => setJob(prev => ({ ...prev, documents: prev.documents.filter((_, i) => i !== index) }))}><X className="h-4 w-4" /></Button>}</div><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{(["pages", "copies"] as const).map(key => <label key={key} className="min-w-0 text-xs"><span className="mb-2 block">{key === "pages" ? "Pages per copy" : "Number of copies"}</span><span className="flex items-center overflow-hidden rounded-lg border border-line"><Button variant="ghost" size="icon" className="shrink-0" aria-label={`Fewer ${key} in document ${index + 1}`} onClick={() => changeDocument(index, key, Math.max(1, document[key] - 1))}><Minus className="h-4 w-4" /></Button><Input type="number" inputMode="numeric" min={1} max={100000} step={1} aria-label={`${key === "pages" ? "Pages per copy in" : "Copies of"} document ${index + 1}`} value={document[key] || ""} onChange={e => changeDocument(index, key, Number(e.target.value))} className="min-w-0 rounded-none border-x border-y-0 text-center shadow-none" /><Button variant="ghost" size="icon" className="shrink-0" aria-label={`More ${key} in document ${index + 1}`} onClick={() => changeDocument(index, key, Math.min(100000, document[key] + 1))}><Plus className="h-4 w-4" /></Button></span></label>)}</div><p className="mt-3 text-right text-xs text-muted-foreground">{(document.pages * document.copies).toLocaleString("en-KE")} {unitLabel}</p></div>)}
        <Button variant="outline" onClick={() => setJob(prev => ({ ...prev, documents: [...prev.documents, { pages: 1, copies: 1 }] }))}><Plus className="h-4 w-4" />Add another document</Button>
        {!volumeValid && <p role="alert" className="text-sm text-destructive">{pageCount !== null && pageCount < rates.minimumPages ? `Add ${(rates.minimumPages - pageCount).toLocaleString("en-KE")} more printed sides to unlock bulk pricing.` : "Enter a positive whole number of pages and copies for every document."}</p>}
        <section className="rounded-xl border border-line bg-paper p-4" aria-label={isPhotocopy ? "Bulk photocopying price tiers" : "Bulk printing price tiers"}>
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-sm font-semibold">Published A4 {isPhotocopy ? "photocopying" : "printing"} rates</h3><span className="text-[11px] text-muted-foreground">KES per printed side</span></div>
          <p className="mt-1 text-xs text-muted-foreground">Your combined volume across all documents sets the rate for every printed side.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {rates.tiers.map(tier => <div key={tier.min} className={`rounded-lg border p-3 ${volumeValid && currentTier.min===tier.min ? "border-service-accent bg-service-tint" : "border-line bg-paper-2"}`}>
              <div className="flex items-center justify-between gap-2"><strong className="text-xs">{tier.min.toLocaleString("en-KE")}–{tier.max===Infinity ? "above" : tier.max.toLocaleString("en-KE")} printed sides</strong>{volumeValid && currentTier.min===tier.min && <span className="text-[10px] font-semibold text-service-accent">Your tier</span>}</div>
              <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]"><span className="text-muted-foreground">B&W single</span><strong>KES {tier.blackWhite.single}</strong><span className="text-muted-foreground">B&W double</span><strong>KES {tier.blackWhite.double}</strong><span className="text-muted-foreground">Colour single</span><strong>KES {tier.colour.single}</strong><span className="text-muted-foreground">Colour double</span><strong>KES {tier.colour.double}</strong></div>
            </div>)}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">Minimum 200 printed sides. Standard A4 white 80gsm. Paper upgrades, binding, rush production and delivery are separate.</p>
        </section>
      </div>}
      {step === 1 && <div className="min-w-0 space-y-6"><h3 className="text-lg font-semibold">{isPhotocopy ? "Copy setup" : "Print setup"}</h3>
        <fieldset><legend className="mb-3 text-sm font-semibold">Paper size</legend><div className="grid gap-3 sm:grid-cols-2"><Option title="A4" detail="Standard document size · automatic estimate" selected={!isA3} onClick={() => setJob(prev => ({ ...prev, size: "A4" }))} /><Option title="A3" detail="Larger format · request a custom quotation" selected={isA3} onClick={() => setJob(prev => ({ ...prev, size: "A3" }))} /></div><p className="mt-2 text-xs text-muted-foreground">A3 bulk rates are confirmed manually. Muchera will not apply A4 rates to larger sheets.</p></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">{isPhotocopy ? "Copy colour" : "Print colour"}</legend><div className="grid gap-3 sm:grid-cols-2"><Option title="Black and white" detail={`KES ${currentBwSingle} single-sided · KES ${currentBwDouble} double-sided / printed side ${volumeValid ? "at this volume" : "once the minimum is reached"}`} selected={job.colour === "bw"} onClick={() => setJob(prev => ({ ...prev, colour: "bw" }))} /><Option title="Full colour" detail={`KES ${currentColourSingle} single-sided · KES ${currentColourDouble} double-sided / printed side ${volumeValid ? "at this volume" : "once the minimum is reached"}`} selected={job.colour === "colour"} onClick={() => setJob(prev => ({ ...prev, colour: "colour" }))} /></div></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Paper stock</legend><div className="grid gap-3 sm:grid-cols-2">{(Object.keys(rates.papers) as (keyof typeof rates.papers)[]).map(key => <Option key={key} title={rates.papers[key].name} detail={key === "white80" ? "Included" : key === "glossy150" ? "+KES 15 single-sided · +KES 8 double-sided / page" : `+${money(rates.papers[key].extra[0])} / page`} selected={job.paper === key} onClick={() => setJob(prev => ({ ...prev, paper: key }))} />)}</div></fieldset>
      </div>}
      {step === 2 && <div className="space-y-5"><h3 className="text-lg font-semibold">Finishing options</h3><p className="text-sm text-muted-foreground">Choose how each document should be prepared after printing.</p><div className="grid gap-3 sm:grid-cols-2">{(Object.keys(rates.bindings) as (keyof typeof rates.bindings)[]).map(key => <Option key={key} title={rates.bindings[key].name} detail={key === "none" ? "Loose printed sheets" : `${money(rates.bindings[key].fee)} per document copy`} selected={job.binding === key} onClick={() => setJob(prev => ({ ...prev, binding: key }))} />)}</div>{job.binding === "tape" && <p className="text-xs text-muted-foreground">Tape binding supports up to 200 sheets per document: 200 pages single-sided or 400 double-sided.</p>}</div>}
      {step === 3 && <div id="bulk-price-options" className="space-y-5"><div><h3 className="text-lg font-semibold">Review your {isPhotocopy ? "copy" : "print"} job</h3><p className="mt-1 text-sm text-muted-foreground">Check the specification and add any production instructions.</p></div>
        <div className="rounded-xl border border-line bg-paper-2 p-4"><dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4"><div><dt className="text-muted-foreground">Size</dt><dd className="font-semibold">{job.size ?? "A4"}</dd></div><div><dt className="text-muted-foreground">Colour</dt><dd className="font-semibold">{job.colour === "bw" ? "Black & white" : "Full colour"}</dd></div><div><dt className="text-muted-foreground">Paper</dt><dd className="font-semibold">{rates.papers[job.paper].name}</dd></div><div><dt className="text-muted-foreground">Finishing</dt><dd className="font-semibold">{rates.bindings[job.binding].name}</dd></div></dl><div className="mt-4 border-t border-line pt-3 text-xs">{job.documents.map((d,i)=><p key={i} className="flex justify-between gap-3 py-1"><span>Document {i+1}: {d.pages} pages × {d.copies} copies</span><strong>{(d.pages*d.copies).toLocaleString("en-KE")}</strong></p>)}<p className="mt-2 flex justify-between border-t border-line pt-3 font-semibold"><span>Total printed sides</span><span>{pageCount?.toLocaleString("en-KE") ?? "—"}</span></p></div></div>
        <label className="block text-sm font-medium">Special instructions <span className="font-normal text-muted-foreground">(optional)</span><Textarea value={job.notes ?? ""} onChange={event => setJob(prev => ({ ...prev, notes: event.target.value.slice(0, 1000) }))} maxLength={1000} rows={3} placeholder="e.g. Keep each document separate, staple each set, or confirm a preferred collection date." className="mt-2" /></label>
        {isA3 ? <div className="rounded-xl border border-service-accent/30 bg-service-tint p-5"><h4 className="font-semibold">A3 quotation required</h4><p className="mt-2 text-sm text-muted-foreground">A3 uses a different production cost. Request a quotation and we’ll confirm the correct rate, paper and finishing before {isPhotocopy ? "copying" : "printing"}.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{([1,2] as const).map(sides=><div key={sides} className="rounded-lg border border-line bg-paper p-3"><p className="text-sm font-semibold">{sides===1 ? "Single-sided" : "Double-sided"}</p>{onSelectionChange ? <Button className="mt-3 w-full" variant="brand" onClick={()=>choose(sides)}>Request A3 quote <ArrowRight className="h-4 w-4" /></Button> : <Button asChild className="mt-3 w-full" variant="brand"><a href={bulkWhatsApp(job,sides,service)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Request quote</a></Button>}<Button variant="ghost" className="mt-1 w-full" onClick={()=>copy(sides)}>{copied===sides ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied===sides ? "Quote copied" : "Copy quote details"}</Button></div>)}</div></div> : <><p className="text-xs text-muted-foreground">Double-sided is charged per printed side, not per physical sheet.</p><div className="grid gap-4 sm:grid-cols-2">{([1,2] as const).map(sides=>{const estimate=bulkEstimate(job,sides);if(!estimate)return null;const label=sides===1 ? "Single-sided" : "Double-sided";return <article key={sides} aria-label={`${label} quote`} className="min-w-0 rounded-lg border border-line bg-paper p-5"><h4 className="text-sm font-semibold">{label}</h4>{estimate.bindingAllowed ? <><p className="my-4 text-3xl font-semibold text-service-accent">{money(estimate.total)}</p><dl className="space-y-3 text-sm">{([[ "Rate per printed side", money(estimate.unitRate) ],[ "Paper upgrade / side", money(estimate.paperExtra) ],[ "Printing", money(estimate.printing) ],[ "Binding", money(estimate.binding) ],[ "Sheets", estimate.sheets.toLocaleString("en-KE") ]] as const).map(([term,value])=><div key={term} className="flex justify-between gap-3"><dt className="text-muted-foreground">{term}</dt><dd>{value}</dd></div>)}</dl>{sides===2 && bulkEstimate(job,1)?.bindingAllowed && bulkEstimate(job,1)!.total>estimate.total && <p className="mt-4 text-sm font-semibold text-service-accent">Saves {money(bulkEstimate(job,1)!.total-estimate.total)}</p>}<div className="mt-5 space-y-2"><div className="grid gap-2 sm:grid-cols-2"><Button asChild variant="brand" className="h-auto min-h-12 w-full whitespace-normal"><a href={bulkWhatsApp(job,sides,service)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Quick Order on WhatsApp</a></Button><Button variant="outline" className="h-auto min-h-12 w-full whitespace-normal" onClick={()=>choose(sides)}>{onSelectionChange ? "Customize details" : "Select this quote"}<ArrowRight className="h-4 w-4" /></Button></div><Button variant="ghost" className="w-full" onClick={()=>copy(sides)}>{copied===sides ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied===sides ? "Quote copied" : "Copy quote"}</Button></div></> : <p className="mt-4 text-sm text-muted-foreground">Too long for tape binding. Maximum 200 sheets. Choose double-sided or another binding.</p>}</article>})}</div>{result?.minimumApplied || bulkEstimate(job,2)?.minimumApplied ? <p className="text-xs text-muted-foreground">Minimum print charge: KES 200. Binding is added separately.</p> : null}</>}
        <p className="text-xs text-muted-foreground">These are estimates; final pricing, turnaround and delivery fees are confirmed before production.</p>{copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}
      </div>}

      <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-5">{step > 0 ? <Button variant="outline" onClick={() => go(step - 1)}><ArrowLeft className="h-4 w-4" />Back</Button> : <span />}<Button variant="brand" className="h-auto min-h-12 whitespace-normal" disabled={!volumeValid} onClick={() => step === 3 ? (setJob(initialJob), setStep(0), setReached(0), setSelectedSides(null), setCopied(null), onSelectionChange?.(null)) : go(step + 1)}>{step === 3 ? <RotateCcw className="h-4 w-4" /> : null}{["Set up your print", "Choose finishing", "Review your quote", "Start over"][step]}{step < 3 && <ArrowRight className="h-4 w-4" />}</Button></div>
      </div>
      <aside className="hidden min-w-0 lg:block" aria-label="Sticky bulk order summary">
        <div className="sticky top-24 space-y-4 rounded-2xl border border-line bg-paper p-5 shadow-sm">
          <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-service-accent">Order summary</p><h3 className="mt-1 text-lg font-semibold">Your estimate</h3><p className="mt-1 text-xs text-muted-foreground">{pageCount?.toLocaleString("en-KE") ?? "—"} {unitLabel} · {job.size} · {rates.papers[job.paper].name}</p></div>
          {isA3 ? <p className="text-sm font-semibold">A3 · Custom quotation</p> : <div className="space-y-3 text-sm"><div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Single-sided</span><strong>{singleEstimate?.bindingAllowed ? money(singleEstimate.total) : "Unavailable"}</strong></div><div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Double-sided</span><strong>{doubleEstimate?.bindingAllowed ? money(doubleEstimate.total) : "Unavailable"}</strong></div></div>}
          <p className="text-xs text-muted-foreground">{rates.bindings[job.binding].name} · {job.colour === "bw" ? "Black & white" : "Full colour"}</p>
          {selectedSides !== null && <div className="rounded-lg bg-paper-2 p-3"><p className="text-xs text-muted-foreground">Selected option</p><p className="mt-1 font-semibold">{selectedSides === 1 ? "Single-sided" : "Double-sided"}</p><p className="text-lg font-bold text-service-accent">{isA3 ? "Custom quote" : money((selectedSides === 1 ? singleEstimate : doubleEstimate)?.total ?? 0)}</p></div>}
          {selectedSides !== null && bulkWhatsApp(job, selectedSides, service) ? <Button asChild variant="brand" className="w-full"><a href={bulkWhatsApp(job, selectedSides, service)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Order on WhatsApp</a></Button> : <p className="text-xs text-muted-foreground">Choose a quote in Step 4 to unlock the order action.</p>}
          {selectedSides !== null && onSelectionChange && <Button variant="outline" className="w-full" onClick={() => choose(selectedSides)}>Customize delivery & turnaround</Button>}
        </div>
      </aside>
      </div>
    </div>
    {selectedSides !== null && volumeValid && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur md:hidden" role="region" aria-label={isPhotocopy ? "Bulk photocopy order actions" : "Bulk print order actions"}>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Estimated total</p><p className="truncate text-base font-bold">{isA3 ? "Custom quote" : money((selectedSides === 1 ? singleEstimate : doubleEstimate)?.total ?? 0)}</p><p className="truncate text-[10px] text-muted-foreground">{pageCount?.toLocaleString("en-KE")} {unitLabel} · Standard turnaround</p></div>
        <div className="flex shrink-0 items-center gap-2">{onSelectionChange && <Button size="sm" variant="outline" onClick={() => choose(selectedSides)}>Customize</Button>}{bulkWhatsApp(job, selectedSides, service) && <Button asChild size="sm" variant="brand"><a href={bulkWhatsApp(job, selectedSides, service)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Order</a></Button>}</div>
      </div>
    </div>}
  </section>;
}
