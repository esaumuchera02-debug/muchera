import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

type TourStep = { title: string; description: string; selector: string; hint: string };

const publicSteps: TourStep[] = [
  { title: "Find the right service", description: "Explore our creative, printing and digital services. Each service page explains what is included and how to get started.", selector: 'a[href="/services"], a[href^="/services/"]', hint: "Open Services from the main navigation." },
  { title: "Start a project", description: "Tell the studio what you need, share your brief and any reference files, then send it for review.", selector: 'a[href="/start-project"], a[href*="start-project"]', hint: "Choose Start a project to send your brief." },
];
const workspaceSteps: TourStep[] = [
  { title: "Track your projects", description: "Your client workspace keeps project progress, quotes, approvals and delivery updates together.", selector: '[data-tour="projects"], a[href="/projects"], a[href^="/projects/"]', hint: "Your project overview keeps the latest progress in one place." },
  { title: "Stay in the conversation", description: "Use Muchera Connect to message the studio, share context and keep project discussions in one place.", selector: '[data-tour="messages"], a[href*="/messages"], button[aria-label*="message" i]', hint: "Open Messages in Muchera Connect." },
  { title: "Meet the studio", description: "Request a video meeting for a project, agree on a time and use the meeting link when the studio confirms it.", selector: '[data-tour="meetings"], a[href*="/meetings"], button[aria-label*="meeting" i]', hint: "Meeting requests are available from your project workspace." },
  { title: "Keep files and invoices close", description: "Find shared project files, delivery documents and invoices from your client workspace whenever you need them.", selector: '[data-tour="files"], a[href*="/files"], a[href*="/invoices"], button[aria-label*="file" i]', hint: "Open Files or Invoices from your workspace." },
];

export function SiteOnboardingTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [target, setTarget] = useState<DOMRect | null>(null);
  const isWorkspace = typeof window !== "undefined" && /^\/projects(?:\/|$)/.test(window.location.pathname);
  const steps = useMemo(() => isWorkspace ? workspaceSteps : publicSteps, [isWorkspace]);
  const locateTarget = useCallback(() => {
    const element = document.querySelector(steps[step]?.selector ?? "");
    if (!element) { setTarget(null); return; }
    const rect = element.getBoundingClientRect();
    setTarget(rect.width && rect.height ? rect : null);
  }, [step, steps]);

  useEffect(() => {
    const openTour = () => { setStep(0); setOpen(true); };
    window.addEventListener("muchera:open-tour", openTour);
    return () => window.removeEventListener("muchera:open-tour", openTour);
  }, []);

  useEffect(() => {
    if (!open) return;
    locateTarget();
    const onChange = () => locateTarget();
    window.addEventListener("resize", onChange);
    window.addEventListener("scroll", onChange, true);
    const observer = new MutationObserver(onChange);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href", "aria-label"] });
    return () => {
      window.removeEventListener("resize", onChange);
      window.removeEventListener("scroll", onChange, true);
      observer.disconnect();
    };
  }, [open, locateTarget]);

  const close = () => { setOpen(false); setStep(0); };
  if (!open) return null;
  const current = steps[step] ?? steps[0]!;

  return (
    <div className="fixed inset-0 z-[100] flex min-h-[100dvh] items-start justify-center overflow-y-auto overscroll-contain bg-slate-950/60 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-[1px] sm:items-center" onClick={close}>
      {target && <div className="pointer-events-none fixed rounded-xl border-2 border-primary shadow-[0_0_0_9999px_rgba(2,6,23,.42),0_0_0_5px_rgba(255,255,255,.8)]" style={{ top: target.top - 6, left: target.left - 6, width: target.width + 12, height: target.height + 12 }} />}
      <section role="dialog" aria-modal="true" aria-labelledby="muchera-tour-title" onClick={(event) => event.stopPropagation()} className="relative z-[2] my-auto w-full max-w-[350px] max-h-[calc(100dvh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto rounded-2xl border border-white/15 bg-background p-5 text-foreground shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="text-[11px] font-bold uppercase tracking-[.16em] text-muted-foreground">Muchera Origin · Guided tour</span>
          <button type="button" onClick={close} className="shrink-0 rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Close tour"><X className="h-4 w-4" /></button>
        </div>
        <div className="mb-3 flex items-center gap-1.5" aria-label={`Step ${step + 1} of ${steps.length}`}>
          {steps.map((item, index) => <span key={item.title} className={`h-1.5 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-muted"}`} />)}
        </div>
        <p className="mb-1 text-xs font-semibold text-primary">STEP {step + 1} OF {steps.length}</p>
        <h2 id="muchera-tour-title" className="text-lg font-bold tracking-tight">{current.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{current.description}</p>
        {!target && <p className="mt-3 rounded-lg bg-muted/70 px-3 py-2 text-xs leading-relaxed text-muted-foreground">{current.hint}</p>}
        <div className="mt-5 flex items-center justify-between gap-3">
          <button type="button" onClick={() => step === 0 ? close() : setStep(value => value - 1)} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
            {step === 0 ? "Close tour" : <><ArrowLeft className="h-4 w-4" /> Back</>}
          </button>
          <button type="button" onClick={() => step === steps.length - 1 ? close() : setStep(value => value + 1)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
            {step === steps.length - 1 ? "Finish tour" : <>Next <ArrowRight className="h-4 w-4" /></>}
          </button>
        </div>
      </section>
    </div>
  );
}
