import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, MessageCircle, Minus, Plus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bulkEstimate, bulkPageCount, bulkQuote, bulkWhatsApp, type BulkJob } from "@/lib/bulk-calculator";
import type { BulkSelection } from "@/lib/bulk-order";
import { bulkCalculatorRates as rates, bulkRate } from "@/lib/service-prices";


const PDFJS_VERSION = "4.10.38";
const PDFJS_MODULE_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`;
const PDFJS_WORKER_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;

function previewPaperTone(paper: BulkJob["paper"]) {
  if (paper === "cream80") return "#f2e6c9";
  if (paper === "white100") return "#fafaf7";
  if (paper === "glossy150") return "#fdfdfd";
  return "#ffffff";
}

function firstPagePrintFilter(colour: BulkJob["colour"], paper: BulkJob["paper"]) {
  const colourFilter = colour === "bw" ? "grayscale(1) contrast(1.08)" : "saturate(1.08)";
  const stockFilter = paper === "cream80"
    ? "sepia(.22) brightness(.98)"
    : paper === "white100"
      ? "contrast(1.03) brightness(1.01)"
      : paper === "glossy150"
        ? "saturate(1.12) contrast(1.04) brightness(1.02)"
        : "";
  return [colourFilter, stockFilter].filter(Boolean).join(" ");
}

function PdfFirstPagePreview({ url, name, colour, paper }: { url: string; name: string; colour: BulkJob["colour"]; paper: BulkJob["paper"] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let cancelled = false;
    type PdfPage = { getViewport: (options: { scale: number }) => { width: number; height: number }; render: (options: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void>; cancel: () => void } };
    type PdfDocument = { getPage: (pageNumber: number) => Promise<PdfPage> };
    let loadingTask: { promise: Promise<PdfDocument>; destroy: () => Promise<void> } | undefined;
    let renderTask: { promise: Promise<void>; cancel: () => void } | undefined;
    setStatus("loading");
    const renderFirstPage = async () => {
      try {
        // Load PDF.js only when a customer uploads a PDF; keep it out of the initial page bundle.
        const pdfjs = await import(/* @vite-ignore */ PDFJS_MODULE_URL);
        if (cancelled) return;
        pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
        const response = await fetch(url);
        if (!response.ok) throw new Error("The uploaded PDF could not be read.");
        const data = await response.arrayBuffer();
        if (cancelled) return;
        loadingTask = pdfjs.getDocument({ data }) as unknown as { promise: Promise<PdfDocument>; destroy: () => Promise<void> };
        const pdf = await loadingTask.promise;
        if (cancelled) return;
        const page = await pdf.getPage(1);
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas rendering is unavailable.");
        const bounds = canvas.parentElement?.getBoundingClientRect();
        const baseViewport = page.getViewport({ scale: 1 });
        const availableWidth = Math.max(1, bounds?.width ?? 180);
        const availableHeight = Math.max(1, bounds?.height ?? 220);
        const scale = Math.min(availableWidth / baseViewport.width, availableHeight / baseViewport.height);
        const viewport = page.getViewport({ scale });
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.floor(viewport.width * pixelRatio));
        canvas.height = Math.max(1, Math.floor(viewport.height * pixelRatio));
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        renderTask = page.render({ canvasContext: context, viewport });
        await renderTask.promise;
        if (!cancelled) setStatus("ready");
      } catch (error) {
        if (!cancelled) {
          console.error("Unable to render uploaded PDF first page", error);
          setStatus("error");
        }
      }
    };
    void renderFirstPage();
    return () => {
      cancelled = true;
      renderTask?.cancel();
      if (loadingTask) void loadingTask.destroy();
    };
  }, [url]);
  return <div className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-[2px]" style={{ background: previewPaperTone(paper) }} aria-label={`First page preview of ${name}`} data-print-colour={colour} data-paper-stock={paper}>
    {status === "loading" && <span className="absolute z-10 rounded bg-white/90 px-2 py-1 text-[9px] font-medium text-neutral-500 shadow">Rendering first page…</span>}
    {status === "error" && <span role="status" className="px-2 text-center text-[9px] leading-4 text-neutral-500">Could not preview this PDF. Open the original file to view it.</span>}
    <canvas ref={canvasRef} style={{ filter: firstPagePrintFilter(colour, paper) }} className={status === "ready" ? "block max-h-full max-w-full object-contain" : "hidden"} />
    <a href={url} target="_blank" rel="noreferrer" className="absolute bottom-1 right-1 z-20 rounded bg-white/90 px-1.5 py-1 text-[8px] font-semibold text-neutral-700 shadow">Open PDF</a>
  </div>;
}

const initialJob: BulkJob = { documents: [{ id: "doc-1", pages: 200, copies: 1 }], colour: "bw", paper: "white80", binding: "none", size: "A4", notes: "" };
const steps = ["Your document", "Print options", "Review & estimate"];
const money = (amount: number) => `KES ${amount.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;
function Option({ selected, title, detail, onClick }: { selected: boolean; title: string; detail?: string; onClick: () => void }) {
  return <Button type="button" title={detail ?? title} variant="outline" aria-pressed={selected} onClick={onClick} className={`h-auto min-h-20 justify-between gap-2 whitespace-normal rounded-lg p-4 text-left ${selected ? "border-service-accent bg-service-tint ring-1 ring-service-accent" : "bg-paper"}`}><span className="flex min-w-0 items-start gap-3"><span aria-hidden="true" className={`mt-0.5 h-8 w-8 shrink-0 rounded-md border border-black/10 shadow-inner ${title.includes("Cream") ? "bg-[#f2e6c9]" : title.includes("Glossy") ? "bg-gradient-to-br from-white via-sky-50 to-slate-200" : title.includes("100gsm") ? "bg-[#f7f7f4]" : "bg-white"}`} /><span>{title}{detail && <span className="mt-1 block text-xs font-normal text-muted-foreground">{detail}</span>}</span></span>{selected && <Check className="h-4 w-4 shrink-0 text-service-accent" />}</Button>;
}
export function BulkCalculator({ service, onSelectionChange, artworkPreviews, uploadSection, printOptionsSection, onDocumentRemoved }: { service: string; onSelectionChange?: (selection: BulkSelection | null) => void; artworkPreviews?: Record<string, { url: string; name: string; type: string }>; uploadSection?: ((documentId: string, index: number, onPageCountDetected: (pages: number | null) => void) => ReactNode) | undefined; onDocumentRemoved?: (documentId: string) => void; printOptionsSection?: ReactNode }) {
  const isPhotocopy = service.toLowerCase().includes("photocopy");
  const unitLabel = isPhotocopy ? "photocopied sides" : "printed sides";
  const [job, setJobState] = useState<BulkJob>(initialJob);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [copied, setCopied] = useState<number | null>(null);
  const [copyError, setCopyError] = useState("");
  const [selectedSides, setSelectedSides] = useState<1 | 2 | null>(null);
  const [lockedDocumentIds, setLockedDocumentIds] = useState<Set<string>>(() => new Set());
  // The cover preview always follows the first document in the job, not whichever file was uploaded last.
  const artworkPreview = job.documents[0] ? artworkPreviews?.[job.documents[0].id ?? "document-1"] : undefined;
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
    setSelectedSides(null);
    setCopied(null);
    setCopyError("");
    onSelectionChange?.(null);
  };
  const changeDocument = (index: number, key: "pages" | "copies", value: number) => { const safeValue = Number.isSafeInteger(value) ? Math.min(100000, Math.max(0, value)) : 0; setJob(prev => ({ ...prev, documents: prev.documents.map((d, i) => i === index ? { ...d, [key]: safeValue } : d) })); };
  const choose = (sides: 1 | 2) => {
    setSelectedSides(sides);
    onSelectionChange?.({ job, sides });
    setCopied(null);
  };
  const continueToOrderDetails = (sides: 1 | 2) => {
    choose(sides);
    window.setTimeout(() => document.getElementById("bulk-order-summary")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };
  const customizeDelivery = () => {
    go(1);
    window.setTimeout(() => document.getElementById("bulk-order-details")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };
  const copy = async (sides: 1 | 2) => {
    const quote = bulkQuote(job, sides, service);
    if (!quote) return;
    try { await navigator.clipboard.writeText(quote); setCopied(sides); setCopyError(""); }
    catch { setCopyError("Could not copy the quote. You can send it on WhatsApp instead."); }
  };
  const previewCard = (() => {
    const physicalSheets = Math.ceil((pageCount ?? 0) / (selectedSides ?? 1));
    const thicknessPerSheet = job.paper === "glossy150" ? 0.18 : job.paper === "white100" ? 0.13 : 0.10;
    const thicknessMm = physicalSheets * thicknessPerSheet;
    const visibleLayers = Math.min(12, Math.max(3, Math.ceil(Math.log2(physicalSheets + 1) * 1.6)));
    const paperTone = previewPaperTone(job.paper);
    const finishName = rates.bindings[job.binding].name;
    return <div className="rounded-2xl border border-line bg-paper p-3 shadow-sm sm:p-5" aria-label="Live 3D print finish preview">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-service-accent">Live 3D preview</p><p className="mt-1 text-xs text-muted-foreground">A visual mock-up of your finished print job</p></div><span className="rounded-full border border-line bg-paper-2 px-2.5 py-1 text-[10px] font-semibold">{job.size} · {job.colour === "bw" ? "B&W" : "Full colour"}</span></div>
      <div className="mt-4 min-w-0 space-y-4">
        <div className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-paper-2 via-paper to-paper-2 sm:h-60" style={{perspective:"900px"}}>
          <div className="absolute bottom-5 left-1/2 h-8 w-36 -translate-x-1/2 rounded-[50%] bg-black/15 blur-lg sm:w-48" />
          <div className="relative h-[124px] w-[90px] sm:h-[178px] sm:w-[128px]" style={{transform: artworkPreview && (artworkPreview.type === "application/pdf" || artworkPreview.name.toLowerCase().endsWith(".pdf")) ? "none" : "rotateY(-27deg) rotateX(8deg)", transformStyle:"preserve-3d"}}>
            {Array.from({length:visibleLayers},(_,index)=><div key={index} className="absolute inset-0 rounded-[3px] border border-black/15" style={{background:paperTone,transform:`translate3d(${index*1.15}px,${index*1.15}px,-${index*0.65}px)`,boxShadow:"1px 2px 2px rgba(0,0,0,.10)"}} />)}
            <div className="absolute inset-0 overflow-hidden rounded-[3px] border border-black/20 p-3 shadow-xl sm:p-4" style={{background:job.paper==="glossy150"?"linear-gradient(135deg,#fff 0%,#f8fafc 58%,#dbeafe 100%)":paperTone,transform: artworkPreview && (artworkPreview.type === "application/pdf" || artworkPreview.name.toLowerCase().endsWith(".pdf")) ? "none" : "translateZ(3px)",boxShadow:"5px 8px 14px rgba(0,0,0,.18)"}}>
              {artworkPreview?.type.startsWith("image/") ? <img src={artworkPreview.url} alt={artworkPreview.name} style={{ filter: firstPagePrintFilter(job.colour, job.paper) }} className="h-full w-full object-contain" /> : artworkPreview && (artworkPreview.type === "application/pdf" || artworkPreview.name.toLowerCase().endsWith(".pdf")) ? <PdfFirstPagePreview key={artworkPreview.url} url={artworkPreview.url} name={artworkPreview.name} colour={job.colour} paper={job.paper} /> : <><div className={`h-2 w-3/4 rounded-sm ${job.colour==="colour"?"bg-gradient-to-r from-sky-500 via-fuchsia-500 to-amber-400":"bg-neutral-800"}`} /><div className="mt-3 h-1 w-1/2 rounded bg-neutral-300" /><div className="mt-1 h-1 w-4/5 rounded bg-neutral-200" />{job.colour==="colour"?<div className="mt-3 grid grid-cols-2 gap-1.5"><div className="h-8 rounded-sm bg-sky-100" /><div className="h-8 rounded-sm bg-amber-100" /></div>:<div className="mt-3 h-8 rounded-sm bg-neutral-100" />}<div className="mt-3 space-y-2">{[0,1,2,3,4,5].map(line=><div key={line} className="h-[2px] rounded-full bg-neutral-300" style={{width:line===2?"68%":line===5?"54%":"92%"}} />)}</div><span className="absolute bottom-2 right-2 text-[8px] font-semibold text-neutral-500">{job.size}</span></>}
            </div>
            {job.binding==="spiral" && <div className="absolute -left-3 top-1 bottom-1 z-20 flex flex-col justify-around" style={{transform:"translateZ(7px)"}}>{Array.from({length:11},(_,i)=><span key={i} className="h-2.5 w-4 rounded-full border-2 border-slate-500 bg-paper shadow-sm" />)}</div>}
            {job.binding==="tape" && <div className="absolute -left-1 top-0 bottom-0 z-20 w-3 border-r border-black/20 bg-gradient-to-r from-slate-700 to-slate-400 shadow-md" style={{transform:"translateZ(7px)"}} />}
            {job.binding==="thread" && <div className="absolute -left-1 top-2 bottom-2 z-20 w-1 border-l-2 border-dashed border-amber-800" style={{transform:"translateZ(8px)"}} />}
          </div>
        </div>
        <div className="min-w-0 space-y-3"><div><p className="text-sm font-semibold">{artworkPreview?.name ?? (isPhotocopy?"Your copy job":"Your print job")}</p><p className="mt-1 text-xs text-muted-foreground">{rates.papers[job.paper].name} · {finishName}</p></div><div className="grid grid-cols-2 gap-x-5 gap-y-2 border-t border-line pt-3 text-xs"><div className="flex min-w-0 flex-col gap-1"><span className="text-muted-foreground">Printed sides</span><strong>{(pageCount??0).toLocaleString("en-KE")}</strong></div><div className="flex min-w-0 flex-col gap-1"><span className="text-muted-foreground">Physical sheets</span><strong>{physicalSheets.toLocaleString("en-KE")}</strong></div><div className="flex min-w-0 flex-col gap-1"><span className="text-muted-foreground">Stack depth</span><strong>{thicknessMm.toFixed(1)} mm</strong></div><div className="flex min-w-0 flex-col gap-1"><span className="text-muted-foreground">Layout</span><strong>{selectedSides===2?"Double-sided":"Single-sided"}</strong></div></div><p className="text-[10px] leading-relaxed text-muted-foreground">Illustrative preview only. Actual paper thickness and finish may vary slightly.</p></div>
      </div>
    </div>;
  })();
  return <section id="pl-calculator" aria-label={isPhotocopy ? "Bulk photocopying price calculator" : "Bulk printing price calculator"} className={`scroll-mt-24 border-t border-line bg-paper py-10 text-foreground ${volumeValid ? "pb-32 md:pb-10" : ""}`}>
    <div className="mx-auto max-w-6xl space-y-6">
      <header><p className="text-[10px] font-bold uppercase tracking-[.18em] text-service-accent">MUCHERA ORIGIN · BULK ORDER</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Order your bulk {isPhotocopy ? "photocopy" : "print"} job</h2><p className="mt-2 text-sm text-muted-foreground">{isPhotocopy ? "Bring each original physical document to our Ngara shop. Use this calculator to estimate the copy run; our team will inspect the originals and confirm the final count and price before copying." : "Add each print document separately and enter pages and copies to get an estimate. Upload a file if you want us to detect the page count; uploading is optional until you choose secure online checkout."}</p><p className="mt-2 text-xs text-muted-foreground">{job.documents.length} {job.documents.length === 1 ? "document" : "documents"} · {pageCount?.toLocaleString("en-KE") ?? "—"} total {unitLabel}</p></header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px]"><div className="min-w-0 space-y-6">
      {/* Keep the sticky preview inside the full-height calculator column so it has a real scroll container to stick within. */}
      <div className={`${step === 2 ? "relative z-10" : "sticky top-[4.5rem] z-30"} -mx-1 px-1 lg:hidden`}>{previewCard}</div>
      <nav aria-label="Calculator steps" className="grid grid-cols-3 gap-2">{steps.map((label, index) => <Button key={label} type="button" variant="ghost" disabled={index > reached} aria-current={step === index ? "step" : undefined} onClick={() => go(index)} className={`h-auto min-h-12 justify-start whitespace-normal rounded-none border-b-2 text-xs ${step === index ? "border-service-accent text-service-accent" : "border-line text-muted-foreground"}`}>{index + 1}. {label}</Button>)}</nav>
      {step === 0 && <div className="space-y-5 rounded-2xl border border-line bg-paper p-4 sm:p-6"><div><h3 className="text-lg font-semibold">1. Your document</h3><p className="mt-1 text-sm text-muted-foreground">Enter the page count and number of copies manually, or upload a file below to detect the pages automatically. You can calculate a price without uploading anything. Bulk pricing starts at {rates.minimumPages.toLocaleString("en-KE")} total printed sides, including all document copies.</p></div>
        <div className="rounded-xl border border-line bg-paper-2 p-4"><div className="flex items-center justify-between gap-3"><label htmlFor="bulk-volume-slider" className="text-sm font-semibold">Quick volume adjustment · first document</label><span className="text-xs font-semibold text-service-accent">{pageCount?.toLocaleString("en-KE") ?? "—"} pages</span></div><input id="bulk-volume-slider" type="range" min={1} max={2000} step={1} value={job.documents[0]?.pages ?? 1} onChange={event => changeDocument(0, "pages", Number(event.target.value))} className="mt-3 w-full accent-current" /><p className="mt-1 text-[11px] text-muted-foreground">Adjust pages per copy. The total updates across every document and copy.</p></div>
        <div className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs ${volumeValid ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300" : "border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-300"}`} role="status" aria-live="polite"><span className="font-semibold">{volumeValid ? "✓ Bulk rate unlocked" : `${(pageCount ?? 0).toLocaleString("en-KE")} / ${rates.minimumPages.toLocaleString("en-KE")} sides`}</span><span>{volumeValid ? `${money(bulkRate(pricingVolume, job.colour, selectedSides ?? 1))} / side` : `Add ${Math.max(0, rates.minimumPages - (pageCount ?? 0)).toLocaleString("en-KE")} more sides to unlock bulk rates`}</span></div>
        {job.documents.map((document, index) => <div key={document.id ?? index} className="rounded-xl border border-line bg-paper p-4"><div className="mb-3 flex items-center justify-between"><h4 className="text-sm font-semibold">`Document ${index + 1}`</h4>{job.documents.length > 1 && <Button variant="ghost" size="icon" title="Remove document" aria-label={`Remove document ${index + 1}`} onClick={() => { const documentId = document.id ?? `document-${index+1}`; onDocumentRemoved?.(documentId); setLockedDocumentIds(prev => { const next = new Set(prev); next.delete(documentId); return next; }); setJob(prev => ({ ...prev, documents: prev.documents.filter((_, i) => i !== index) })); }}><X className="h-4 w-4" /></Button>}</div><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{(["pages", "copies"] as const).map(key => <label key={key} className="min-w-0 text-xs"><span className="mb-2 block">{key === "pages" ? "Pages per copy" : "Number of copies"}</span><span className="flex items-center overflow-hidden rounded-lg border border-line"><Button variant="ghost" size="icon" className="shrink-0" aria-label={`Fewer ${key} in document ${index + 1}`} disabled={key === "pages" && lockedDocumentIds.has(document.id ?? `document-${index+1}`)} onClick={() => changeDocument(index, key, Math.max(1, document[key] - 1))}><Minus className="h-4 w-4" /></Button><Input type="number" inputMode="numeric" min={1} max={100000} step={1} aria-label={`${key === "pages" ? "Pages per copy in" : "Copies of"} document ${index + 1}`} value={document[key] || ""} readOnly={key === "pages" && lockedDocumentIds.has(document.id ?? `document-${index+1}`)} onChange={e => changeDocument(index, key, Number(e.target.value))} className="min-w-0 rounded-none border-x border-y-0 text-center shadow-none" /><Button variant="ghost" size="icon" className="shrink-0" aria-label={`More ${key} in document ${index + 1}`} disabled={key === "pages" && lockedDocumentIds.has(document.id ?? `document-${index+1}`)} onClick={() => changeDocument(index, key, Math.min(100000, document[key] + 1))}><Plus className="h-4 w-4" /></Button></span></label>)}</div><p className="mt-3 text-right text-xs text-muted-foreground">{(document.pages * document.copies).toLocaleString("en-KE")} {unitLabel}</p>{!isPhotocopy && uploadSection && <div className="mt-4 border-t border-line pt-4">{uploadSection(document.id ?? `document-${index+1}`, index, pages => { const id = document.id ?? `document-${index+1}`; if (pages === null) { setLockedDocumentIds(prev => { const next = new Set(prev); next.delete(id); return next; }); } else if (Number.isInteger(pages) && pages > 0) { changeDocument(index, "pages", pages); setLockedDocumentIds(prev => new Set(prev).add(id)); } })}</div>}</div>)}
        <Button variant="outline" onClick={() => setJob(prev => ({ ...prev, documents: [...prev.documents, { id: `doc-${Date.now()}-${prev.documents.length+1}`, pages: 1, copies: 1 }] }))}><Plus className="h-4 w-4" />Add another document</Button>
        {!volumeValid && <p role="alert" className="text-sm text-destructive">{pageCount !== null && pageCount < rates.minimumPages ? `Add ${(rates.minimumPages - pageCount).toLocaleString("en-KE")} more printed sides to unlock bulk pricing.` : "Enter a positive whole number of pages and copies for every document."}</p>}
        <Button variant="brand" className="h-12 w-full sm:w-auto" disabled={!volumeValid} onClick={() => go(1)}>{isPhotocopy ? "Set up your copies" : "Set up your print"}<ArrowRight className="h-4 w-4" /></Button>
        <details className="group rounded-xl border border-line bg-paper">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold"><span>View published volume tiers</span><span className="text-muted-foreground transition-transform group-open:rotate-180">⌄</span></summary>
          <div className="border-t border-line p-4">
        <section className="rounded-xl border border-line bg-paper p-4" aria-label={isPhotocopy ? "Bulk photocopying price tiers" : "Bulk printing price tiers"}>
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-sm font-semibold">Published A4 {isPhotocopy ? "photocopying" : "printing"} rates</h3><span className="text-[11px] text-muted-foreground">KES per printed side</span></div>
          <p className="mt-1 text-xs text-muted-foreground">Your combined volume across all documents sets the rate for every printed side.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {rates.tiers.map(tier => <div key={tier.min} className={`rounded-lg border p-3 ${volumeValid && currentTier.min===tier.min ? "border-service-accent bg-service-tint" : "border-line bg-paper-2"}`}>
              <div className="flex items-center justify-between gap-2"><strong className="text-xs">{tier.min.toLocaleString("en-KE")}–{tier.max===Infinity ? "above" : tier.max.toLocaleString("en-KE")} printed sides</strong><div className="flex flex-wrap justify-end gap-1">{tier.min===2500 && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">Lowest unit rates</span>}{tier.min===1000 && <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">High-volume rate</span>}{volumeValid && currentTier.min===tier.min && <span className="rounded-full bg-service-tint px-2 py-0.5 text-[10px] font-semibold text-service-accent">Your tier</span>}</div></div>
              <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]"><span className="text-muted-foreground">B&W single</span><strong>KES {tier.blackWhite.single}</strong><span className="text-muted-foreground">B&W double</span><strong>KES {tier.blackWhite.double}</strong><span className="text-muted-foreground">Colour single</span><strong>KES {tier.colour.single}</strong><span className="text-muted-foreground">Colour double</span><strong>KES {tier.colour.double}</strong></div>
            </div>)}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">Minimum 200 printed sides. Standard A4 white 80gsm. Paper upgrades, binding, rush production and delivery are separate.</p>
        </section>
          </div>
        </details>
      </div>}
      {step === 1 && <div className="min-w-0 space-y-6 rounded-2xl border border-line bg-paper p-4 sm:p-6"><h3 className="text-lg font-semibold">2. Print options</h3><p className="text-sm text-muted-foreground">Choose turnaround, sides, colour, paper size and finishing for this job.</p>{printOptionsSection && <div className="rounded-xl border border-line bg-paper-2 p-4">{printOptionsSection}</div>}<fieldset><legend className="mb-3 text-sm font-semibold">Printed sides</legend><div className="grid gap-3 sm:grid-cols-2">{([1,2] as const).map(sides=>{const estimate=bulkEstimate(job,sides);return <Option key={sides} title={sides===1 ? "Single-sided" : "Double-sided"} detail={estimate?.bindingAllowed ? money(estimate.total)+" estimated" : "Unavailable with this binding"} selected={selectedSides===sides} onClick={()=>choose(sides)} />;})}</div><p className="mt-2 text-xs text-muted-foreground">Double-sided is charged per printed side and uses fewer physical sheets.</p></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Paper size</legend><div className="grid gap-3 sm:grid-cols-2"><Option title="A4" detail="Standard document size · automatic estimate" selected={!isA3} onClick={() => setJob(prev => ({ ...prev, size: "A4" }))} /><Option title="A3" detail="Larger format · request a custom quotation" selected={isA3} onClick={() => setJob(prev => ({ ...prev, size: "A3" }))} /></div><p className="mt-2 text-xs text-muted-foreground">A3 bulk rates are confirmed manually. Muchera will not apply A4 rates to larger sheets.</p></fieldset><fieldset><legend className="mb-3 text-sm font-semibold">Finishing</legend><div className="grid gap-3 sm:grid-cols-2">{(Object.keys(rates.bindings) as (keyof typeof rates.bindings)[]).map(key => <Option key={key} title={rates.bindings[key].name} detail={key === "none" ? "Loose printed sheets" : `${money(rates.bindings[key].fee)} per document copy`} selected={job.binding === key} onClick={() => setJob(prev => ({ ...prev, binding: key }))} />)}</div>{job.binding === "tape" && <p className="mt-2 text-xs text-muted-foreground">Tape binding supports up to 200 sheets per document: 200 pages single-sided or 400 double-sided.</p>}</fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">{isPhotocopy ? "Copy colour" : "Print colour"}</legend><div className="grid gap-3 sm:grid-cols-2"><Option title="Black and white" detail={`KES ${currentBwSingle} single-sided · KES ${currentBwDouble} double-sided / printed side ${volumeValid ? "at this volume" : "once the minimum is reached"}`} selected={job.colour === "bw"} onClick={() => setJob(prev => ({ ...prev, colour: "bw" }))} /><Option title="Full colour" detail={`KES ${currentColourSingle} single-sided · KES ${currentColourDouble} double-sided / printed side · +${money(Math.max(0, currentColourSingle - currentBwSingle))} / side vs B&W`} selected={job.colour === "colour"} onClick={() => setJob(prev => ({ ...prev, colour: "colour" }))} /></div></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold">Paper stock</legend><div className="grid gap-3 sm:grid-cols-2">{(Object.keys(rates.papers) as (keyof typeof rates.papers)[]).map(key => <Option key={key} title={rates.papers[key].name} detail={key === "white80" ? "Included" : key === "glossy150" ? "+KES 15 single-sided · +KES 8 double-sided / page" : `+${money(rates.papers[key].extra[0])} / page`} selected={job.paper === key} onClick={() => setJob(prev => ({ ...prev, paper: key }))} />)}</div></fieldset>
      </div>}

      {step === 2 && <div id="bulk-price-options" className="space-y-5 rounded-2xl border border-line bg-paper p-4 sm:p-6"><div><h3 className="text-lg font-semibold">Review your {isPhotocopy ? "copy" : "print"} job</h3><p className="mt-1 text-sm text-muted-foreground">Check the specification and add any production instructions.</p></div>
        <div className="rounded-xl border border-line bg-paper-2 p-4"><dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4"><div><dt className="text-muted-foreground">Size</dt><dd className="font-semibold">{job.size ?? "A4"}</dd></div><div><dt className="text-muted-foreground">Colour</dt><dd className="font-semibold">{job.colour === "bw" ? "Black & white" : "Full colour"}</dd></div><div><dt className="text-muted-foreground">Paper</dt><dd className="font-semibold">{rates.papers[job.paper].name}</dd></div><div><dt className="text-muted-foreground">Finishing</dt><dd className="font-semibold">{rates.bindings[job.binding].name}</dd></div></dl><div className="mt-4 border-t border-line pt-3 text-xs">{job.documents.map((d,i)=><p key={i} className="flex justify-between gap-3 py-1"><span>Document {i+1}: {d.pages} pages × {d.copies} copies</span><strong>{(d.pages*d.copies).toLocaleString("en-KE")}</strong></p>)}<p className="mt-2 flex justify-between border-t border-line pt-3 font-semibold"><span>Total printed sides</span><span>{pageCount?.toLocaleString("en-KE") ?? "—"}</span></p></div></div>
        <label className="block text-sm font-medium">Special instructions <span className="font-normal text-muted-foreground">(optional)</span><Textarea value={job.notes ?? ""} onChange={event => setJob(prev => ({ ...prev, notes: event.target.value.slice(0, 1000) }))} maxLength={1000} rows={3} placeholder="e.g. Keep each document separate, staple each set, or confirm a preferred collection date." className="mt-2" /></label>
        {isA3 ? <div className="rounded-xl border border-service-accent/30 bg-service-tint p-5"><h4 className="font-semibold">A3 quotation required</h4><p className="mt-2 text-sm text-muted-foreground">A3 uses a different production cost. Request a quotation and we’ll confirm the correct rate, paper and finishing before {isPhotocopy ? "copying" : "printing"}.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{([1,2] as const).map(sides=><div key={sides} className="rounded-lg border border-line bg-paper p-3"><p className="text-sm font-semibold">{sides===1 ? "Single-sided" : "Double-sided"}</p>{onSelectionChange ? <Button className="mt-3 w-full" variant="brand" onClick={()=>choose(sides)}>Request A3 quote <ArrowRight className="h-4 w-4" /></Button> : <Button asChild className="mt-3 w-full" variant="brand"><a href={bulkWhatsApp(job,sides,service)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Request quote</a></Button>}<Button variant="ghost" className="mt-1 w-full" onClick={()=>copy(sides)}>{copied===sides ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied===sides ? "Quote copied" : "Copy quote details"}</Button></div>)}</div></div> : <><p className="text-xs text-muted-foreground">Double-sided is charged per printed side, not per physical sheet.</p><div className="grid gap-4 sm:grid-cols-2">{([1,2] as const).map(sides=>{const estimate=bulkEstimate(job,sides);if(!estimate)return null;const label=sides===1 ? "Single-sided" : "Double-sided";return <article key={sides} aria-label={`${label} quote`} className="min-w-0 rounded-lg border border-line bg-paper p-5"><h4 className="text-sm font-semibold">{label}</h4>{estimate.bindingAllowed ? <><p key={estimate.total} className="price-odometer my-4 text-3xl font-semibold text-service-accent">{money(estimate.total)}</p><dl className="space-y-3 text-sm">{([[ "Rate per printed side", money(estimate.unitRate) ],[ "Paper upgrade / side", money(estimate.paperExtra) ],[ "Printing", money(estimate.printing) ],[ "Binding", money(estimate.binding) ],[ "Sheets", estimate.sheets.toLocaleString("en-KE") ]] as const).map(([term,value])=><div key={term} className="flex justify-between gap-3"><dt className="text-muted-foreground">{term}</dt><dd>{value}</dd></div>)}</dl>{sides===2 && bulkEstimate(job,1)?.bindingAllowed && bulkEstimate(job,1)!.total>estimate.total && <p className="mt-4 text-sm font-semibold text-service-accent">Saves {money(bulkEstimate(job,1)!.total-estimate.total)} · uses {Math.ceil((pageCount ?? 0) / 2).toLocaleString("en-KE")} sheets instead of {(pageCount ?? 0).toLocaleString("en-KE")} (half as many sheets)</p>}<div className="mt-5 space-y-2"><Button variant="brand" className="h-auto min-h-12 w-full whitespace-normal" onClick={()=>continueToOrderDetails(sides)}>Continue to order details <ArrowRight className="h-4 w-4" /></Button><Button variant="ghost" className="w-full" onClick={()=>copy(sides)}>{copied===sides ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied===sides ? "Quote copied" : "Copy quote"}</Button></div></> : <p className="mt-4 text-sm text-muted-foreground">Too long for tape binding. Maximum 200 sheets. Choose double-sided or another binding.</p>}</article>})}</div>{result?.minimumApplied || bulkEstimate(job,2)?.minimumApplied ? <p className="text-xs text-muted-foreground">Minimum print charge: KES 200. Binding is added separately.</p> : null}</>}
        <p className="text-xs text-muted-foreground">These are estimates; final pricing, turnaround and delivery fees are confirmed before production.</p>{copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}
      </div>}
      <div className={`flex flex-wrap justify-between gap-3 border-t border-line pt-5 ${step === 0 ? "hidden" : ""}`}>{step > 0 ? <Button variant="outline" onClick={() => go(step - 1)}><ArrowLeft className="h-4 w-4" />Back</Button> : <span />}<Button variant="brand" className="h-auto min-h-12 whitespace-normal" disabled={!volumeValid} onClick={() => step === 2 ? (setJob(initialJob), setStep(0), setReached(0), setSelectedSides(null), setCopied(null), onSelectionChange?.(null)) : go(step + 1)}>{step === 2 ? <RotateCcw className="h-4 w-4" /> : null}{["Set up your print", "Review your estimate", "Start over"][step]}{step < 2 && <ArrowRight className="h-4 w-4" />}</Button></div>
      </div>
      <aside className={`hidden min-w-0 self-start space-y-4 lg:block ${step === 2 ? "relative" : "lg:sticky lg:top-20"}`} aria-label="Bulk order preview and summary">
        {step > 0 && <div className="min-w-0">{previewCard}</div>}
        <div className="space-y-4 rounded-2xl border border-line bg-paper p-5 shadow-sm">
          <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-service-accent">Order summary</p><h3 className="mt-1 text-lg font-semibold">Your estimate</h3><p className="mt-1 text-xs text-muted-foreground">{pageCount?.toLocaleString("en-KE") ?? "—"} {unitLabel} · {job.size} · {rates.papers[job.paper].name}</p></div>
          {isA3 ? <p className="text-sm font-semibold">A3 · Custom quotation</p> : <div className="space-y-3 text-sm"><div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Single-sided</span><strong>{singleEstimate?.bindingAllowed ? money(singleEstimate.total) : "Unavailable"}</strong></div><div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Double-sided</span><strong>{doubleEstimate?.bindingAllowed ? money(doubleEstimate.total) : "Unavailable"}</strong></div></div>}
          <p className="text-xs text-muted-foreground">{rates.bindings[job.binding].name} · {job.colour === "bw" ? "Black & white" : "Full colour"}</p>
          {selectedSides !== null && <div className="rounded-lg bg-paper-2 p-3"><p className="text-xs text-muted-foreground">Selected option</p><p className="mt-1 font-semibold">{selectedSides === 1 ? "Single-sided" : "Double-sided"}</p><p className="text-lg font-bold text-service-accent">{isA3 ? "Custom quote" : money((selectedSides === 1 ? singleEstimate : doubleEstimate)?.total ?? 0)}</p></div>}
          {selectedSides !== null ? <Button variant="brand" className="w-full" onClick={() => continueToOrderDetails(selectedSides)}>Continue to order details <ArrowRight className="h-4 w-4" /></Button> : <p className="text-xs text-muted-foreground">Choose a quote in Step 3 to continue.</p>}
          {selectedSides !== null && onSelectionChange && <Button variant="outline" className="w-full" onClick={customizeDelivery}>Customize delivery & turnaround</Button>}
        </div>
      </aside>
    </div>
    </div>
    {volumeValid && <div className="bulk-order-bar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur md:hidden" role="region" aria-label={isPhotocopy ? "Bulk photocopy order actions" : "Bulk print order actions"}>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{step === 0 ? "Your document volume" : "Estimated total"}</p><p key={`${step}-${selectedSides}-${pageCount}-${job.colour}-${job.paper}-${job.binding}`} className="price-odometer truncate text-base font-bold">{step === 0 ? (pageCount?.toLocaleString("en-KE") ?? "—") + " printed sides" : isA3 ? "Custom quote" : selectedSides === null ? "Choose a quote" : money((selectedSides === 1 ? singleEstimate : doubleEstimate)?.total ?? 0)}</p><p className="truncate text-[10px] text-muted-foreground">{step === 0 ? "Minimum " + rates.minimumPages.toLocaleString("en-KE") + " sides to unlock bulk pricing" : (pageCount?.toLocaleString("en-KE") ?? "—") + " " + unitLabel + " · Standard turnaround"}</p></div>
        {step < 2 ? <Button size="sm" variant="brand" disabled={!volumeValid} onClick={() => go(step + 1)}>{step === 0 ? "Print options" : "Review estimate"}<ArrowRight className="h-4 w-4" /></Button> : <div className="flex shrink-0 items-center gap-2">{selectedSides !== null && onSelectionChange && <Button size="sm" variant="outline" onClick={() => continueToOrderDetails(selectedSides)}>Order details</Button>}</div>}
      </div>
    </div>}
  </section>;
}
