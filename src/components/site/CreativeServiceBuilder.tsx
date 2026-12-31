import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Clock3, Layers3, Palette, ShieldCheck, Video } from "lucide-react";
import type { StudioService } from "@/lib/service-catalog";

type Props = {
  service: StudioService;
  packageType: string;
  setPackageType: (value: string) => void;
  duration: string;
  setDuration: (value: string) => void;
  format: string;
  setFormat: (value: string) => void;
  designStyle: string;
  setDesignStyle: (value: string) => void;
  turnaround: string;
  setTurnaround: (value: string) => void;
  paymentPreference: string;
  setPaymentPreference: (value: string) => void;
};

const packages = [
  { value: "single_project", title: "Single project", detail: "One focused creative deliverable" },
  { value: "multi_asset_pack", title: "Multi-asset pack", detail: "A coordinated set of deliverables" },
  { value: "ongoing_monthly", title: "Ongoing / monthly", detail: "Recurring creative support" },
] as const;
const styles = [
  { value: "Minimal & modern", title: "Minimal", detail: "Clean, restrained and considered" },
  { value: "Bold & expressive", title: "Bold", detail: "High contrast and energetic" },
  { value: "Luxury / editorial", title: "Editorial", detail: "Refined typography and composition" },
  { value: "Playful", title: "Playful", detail: "Colourful and expressive" },
  { value: "Match existing brand", title: "On-brand", detail: "Follow your existing identity" },
  { value: "Help me choose", title: "Guide me", detail: "Recommend a direction" },
] as const;

export function CreativeServiceBuilder(props: Props) {
  const [step, setStep] = useState(0);
  const isMotion = props.service.department === "motion";
  const isUgc = props.service.slug === "ugc-video-content";
  const steps = [
    { label: "Scope", icon: Layers3 },
    { label: "Direction", icon: Palette },
    { label: "Timeline & payment", icon: ShieldCheck },
  ];
  const selectedPackage = packages.find(item => item.value === props.packageType)?.title ?? "Single project";
  const selectedStyle = styles.find(item => item.value === props.designStyle)?.title ?? "Not selected";
  const selectedDuration = props.duration || "Choose duration";
  const selectedFormat = props.format === "multiple" ? "Multiple formats" : props.format;
  const selectedTimeline = props.turnaround === "urgent" ? "Rush requested" : props.turnaround === "flexible" ? "Flexible timing" : "Standard timing";
  const payment = props.paymentPreference === "direct" ? "50/50 direct" : props.paymentPreference === "upfront" ? "100% upfront" : "Discuss after quote";

  function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
    return <button type="button" onClick={onClick} aria-pressed={selected} className={`rounded-xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-service-accent ${selected ? "border-service-accent bg-paper shadow-sm ring-1 ring-service-accent/20" : "border-line bg-paper hover:border-service-accent/50"}`}>{children}</button>;
  }

  return <section className="mb-7 overflow-hidden rounded-2xl border border-line bg-paper shadow-sm" aria-label="Guided creative service builder">
    <div className="border-b border-line p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-service-accent">Guided setup · 3 steps</p><h3 className="mt-1 font-display text-xl sm:text-2xl">Shape your creative brief</h3><p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">Make a few quick choices. You can add the detailed direction and files below.</p></div>
        <span className="rounded-full bg-paper-2 px-3 py-1.5 text-[10px] font-semibold text-muted-foreground">Step {step + 1} of 3</span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {steps.map((item, index) => { const Icon = item.icon; return <button key={item.label} type="button" onClick={() => setStep(index)} className={`flex min-w-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition-colors ${step === index ? "bg-foreground text-background" : index < step ? "bg-paper-2 text-foreground" : "bg-paper-2/60 text-muted-foreground"}`} aria-current={step === index ? "step" : undefined}><Icon className="h-4 w-4 shrink-0"/><span className="hidden truncate sm:inline">{item.label}</span><span className="sm:hidden">{index + 1}</span>{index < step && <Check className="ml-auto h-3.5 w-3.5 shrink-0"/>}</button>; })}
      </div>
    </div>
    <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_230px]">
      <div className="min-w-0">
        {step === 0 && <div className="space-y-5">
          <div><h4 className="font-semibold">{isUgc ? "What UGC scope do you need?" : "What are we creating?"}</h4><p className="mt-1 text-xs text-muted-foreground">{isUgc ? "Choose one video, a set of assets or ongoing creator content." : "Choose the size of the engagement."}</p><div className="mt-3 grid gap-2 sm:grid-cols-3">{packages.map(item => <Choice key={item.value} selected={props.packageType === item.value} onClick={() => props.setPackageType(item.value)}><span className="block text-sm font-semibold">{item.title}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{item.detail}</span></Choice>)}</div></div>
          {isMotion ? <div><h4 className="font-semibold">Target video length</h4><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{["15–30s","30–60s","1–3 min","5–10 min","10+ min"].map(value => <Choice key={value} selected={props.duration === value} onClick={() => props.setDuration(value)}><span className="text-sm font-semibold">{value}</span></Choice>)}</div>{isUgc && <div className="mt-5 rounded-xl border border-line bg-paper-2 p-4"><h4 className="font-semibold">UGC deliverables to discuss</h4><div className="mt-3 grid gap-2 sm:grid-cols-2">{["On-camera spokesperson","Product demonstration","Hooks and captions","Voice-over","Raw clips (optional)","Ad variations (optional)"].map(item => <div key={item} className="rounded-lg border border-line bg-paper p-3 text-xs">{item}</div>)}</div><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Select your final deliverables in the detailed brief. Pricing is confirmed after review.</p></div>}<h4 className="mt-5 font-semibold">Aspect ratio</h4><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{([["9:16","Reels / Shorts"],["16:9","YouTube"],["1:1","Feed"],["multiple","Multiple"]] as const).map(([value,label]) => <Choice key={value} selected={props.format === value} onClick={() => props.setFormat(value)}><span className="block text-sm font-semibold">{value}</span><span className="mt-1 block text-[11px] text-muted-foreground">{label}</span></Choice>)}</div></div> : <div><h4 className="font-semibold">What kind of design support?</h4><p className="mt-1 text-xs text-muted-foreground">Your selected service is {props.service.name}. The studio will confirm the exact deliverables in your quote.</p><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{["Concept & direction","Multiple variations","Social adaptations","Print-ready artwork","Editable source","Brand consistency"].map(value => <div key={value} className="rounded-xl border border-line bg-paper-2/50 p-3 text-xs">{value}</div>)}</div></div>}
        </div>}
        {step === 1 && <div><h4 className="font-semibold">Choose a visual direction</h4><p className="mt-1 text-xs text-muted-foreground">This is a starting point, not a restriction. Add reference links and notes in the detailed brief below.</p><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{styles.map(item => <Choice key={item.value} selected={props.designStyle === item.value} onClick={() => props.setDesignStyle(item.value)}><span className="block text-sm font-semibold">{item.title}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{item.detail}</span></Choice>)}</div>{isMotion && <div className="mt-5 rounded-xl border border-line bg-paper-2 p-4"><div className="flex items-center gap-2 text-sm font-semibold"><Video className="h-4 w-4"/>{isUgc ? "Creator and brand direction" : "Motion direction"}</div><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{isUgc ? "Share the product, audience, key message, creator style, usage platforms and any talking points. Add sample UGC videos or brand references below." : "Use the references field below for a sample video, music direction, pacing or animation style. You can also share footage through a Drive or Dropbox link."}</p></div>}</div>}
        {step === 2 && <div className="space-y-5">
          <div><h4 className="font-semibold">When do you need it?</h4><div className="mt-3 grid gap-2 sm:grid-cols-3">{([["standard","Standard","Normal studio queue"],["urgent","Rush","Request priority scheduling"],["flexible","Flexible","Let’s agree a suitable date"]] as const).map(([value,title,detail]) => <Choice key={value} selected={props.turnaround === value} onClick={() => props.setTurnaround(value)}><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-xs text-muted-foreground">{detail}</span></Choice>)}</div><p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="h-3.5 w-3.5"/>Exact turnaround and any rush fee are confirmed in your quote.</p></div>
          <div><h4 className="font-semibold">Payment preference</h4><div className="mt-3 grid gap-2 sm:grid-cols-3">{([["discuss","Discuss after quote","Agree the terms first"],["direct","50/50 direct","Deposit, then balance"],["upfront","100% upfront","Pay the agreed total first"]] as const).map(([value,title,detail]) => <Choice key={value} selected={props.paymentPreference === value} onClick={() => props.setPaymentPreference(value)}><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-xs text-muted-foreground">{detail}</span></Choice>)}</div><p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5"/>No charge until you approve the written quote.</p></div>
        </div>}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4"><button type="button" disabled={step === 0} onClick={() => setStep(value => Math.max(0, value - 1))} className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium disabled:opacity-40"><ArrowLeft className="h-4 w-4"/>Back</button>{step < 2 ? <button type="button" onClick={() => setStep(value => Math.min(2, value + 1))} className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background">Continue<ArrowRight className="h-4 w-4"/></button> : <button type="button" onClick={() => document.getElementById("creative-brief-details")?.scrollIntoView({ behavior: "smooth", block: "start" })} className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background">Continue to details<ArrowRight className="h-4 w-4"/></button>}</div>
      </div>
      <aside className="h-fit rounded-xl border border-line bg-paper-2 p-4 lg:sticky lg:top-24"><p className="text-[10px] font-bold uppercase tracking-[.15em] text-muted-foreground">Live brief summary</p><h4 className="mt-2 font-display text-lg">{props.service.name}</h4><dl className="mt-4 space-y-3 text-xs"><div><dt className="text-muted-foreground">Package</dt><dd className="mt-0.5 font-semibold">{selectedPackage}</dd></div>{isMotion && <><div><dt className="text-muted-foreground">Duration</dt><dd className="mt-0.5 font-semibold">{selectedDuration}</dd></div><div><dt className="text-muted-foreground">Format</dt><dd className="mt-0.5 font-semibold">{selectedFormat}</dd></div></>}{!isMotion && <div><dt className="text-muted-foreground">Style</dt><dd className="mt-0.5 font-semibold">{selectedStyle}</dd></div>}<div><dt className="text-muted-foreground">Timeline</dt><dd className="mt-0.5 font-semibold">{selectedTimeline}</dd></div><div><dt className="text-muted-foreground">Payment</dt><dd className="mt-0.5 font-semibold">{payment}</dd></div></dl><div className="mt-4 border-t border-line pt-3 text-[11px] leading-relaxed text-muted-foreground">Starting estimate and delivery date are confirmed after the studio reviews your full brief.</div></aside>
    </div>
  </section>;
}
