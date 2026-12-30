import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, X } from "lucide-react";

type TourStep = {
  title: string;
  description: string;
  selector: string;
  hint: string;
};

const steps: TourStep[] = [
  { title: "Find the right service", description: "Explore our creative, printing and digital services. Each service page explains what is included and how to get started.", selector: 'a[href="/services"], a[href^="/services/"]', hint: "Open Services from the main navigation." },
  { title: "Start a project", description: "Tell the studio what you need, share your brief and any reference files, then send it for review.", selector: 'a[href="/start-project"], a[href*="start-project"]', hint: "Choose Start a project to send your brief." },
  { title: "Track your projects", description: "Your client workspace keeps project progress, quotes, approvals and delivery updates together.", selector: 'a[href="/projects"], a[href^="/projects/"]', hint: "Open Projects in your account navigation." },
  { title: "Stay in the conversation", description: "Use Muchera Connect to message the studio, share context and keep project discussions in one place.", selector: '[data-tour="messages"], a[href*="/messages"], button[aria-label*="message" i]', hint: "Look for Messages in the client workspace." },
  { title: "Meet the studio", description: "Request a video meeting for a project, agree on a time and use the meeting link when the studio confirms it.", selector: '[data-tour="meetings"], a[href*="/meetings"], button[aria-label*="meeting" i]', hint: "Meeting requests are available from your project workspace." },
  { title: "Keep files and invoices close", description: "Find shared project files, delivery documents and invoices from your client workspace whenever you need them.", selector: '[data-tour="files"], a[href*="/files"], a[href*="/invoices"], button[aria-label*="file" i]', hint: "Open Files or Invoices from your workspace." },
];

const STORAGE_KEY = "muchera-origin-onboarding-v1";

export function SiteOnboardingTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [target, setTarget] = useState<DOMRect | null>(null);
  const [ready, setReady] = useState(false);

  const locateTarget = useCallback(() => {
    const selector = steps[step]?.selector;
    if (!selector) {
      setTarget(null);
      return;
    }
    const element = document.querySelector(selector);
    if (!element) {
      setTarget(null);
      return;
    }
    const rect = element.getBoundingClientRect();
    setTarget(rect.width && rect.height ? rect : null);
  }, [step]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setReady(true);
      try {
        if (!localStorage.getItem(STORAGE_KEY)) setOpen(true);
      } catch {
        setOpen(true);
      }
    }, 1100);
    return () => window.clearTimeout(timer);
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

  const finish = useCallback(() => {
    try { localStorage.setItem(STORAGE_KEY, "complete"); } catch { /* storage may be unavailable */ }
    setOpen(false);
    setStep(0);
  }, []);

  if (!ready) return null;

  const current = steps[step] ?? steps[0]!;
  const cardStyle = target
    ? { top: Math.min(Math.max(target.bottom + 14, 18), window.innerHeight - 250), left: Math.min(Math.max(target.left, 16), window.innerWidth - 360) }
    : { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };

  return (
    <>
      {!open && (
        <button type="button" onClick={() => { setStep(0); setOpen(true); }} className="fixed bottom-5 right-4 z-[80] inline-flex items-center gap-2 rounded-full border border-border bg-background/95 px-4 py-2.5 text-xs font-semibold text-foreground shadow-xl backdrop-blur transition hover:-translate-y-0.5 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label="Take the Muchera Origin guided tour">
          <Compass className="h-4 w-4" /> Take a tour
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[100]">
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[1px]" onClick={finish} aria-hidden="true" />
          {target && (
            <div className="pointer-events-none absolute rounded-xl border-2 border-primary shadow-[0_0_0_9999px_rgba(2,6,23,.42),0_0_0_5px_rgba(255,255,255,.8)] transition-all duration-200" style={{ top: target.top - 6, left: target.left - 6, width: target.width + 12, height: target.height + 12 }} />
          )}
          <section role="dialog" aria-modal="true" aria-labelledby="muchera-tour-title" className="absolute z-[2] w-[min(350px,calc(100vw-32px))] rounded-2xl border border-white/15 bg-background p-5 text-foreground shadow-2xl" style={cardStyle}>
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[.16em] text-muted-foreground">Muchera Origin · Guided tour</span>
              <button type="button" onClick={finish} className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Close tour"><X className="h-4 w-4" /></button>
            </div>
            <div className="mb-3 flex items-center gap-1.5" aria-label={`Step ${step + 1} of 6`}>
              {steps.map((item, index) => <span key={item.title} className={`h-1.5 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-muted"}`} />)}
            </div>
            <p className="mb-1 text-xs font-semibold text-primary">STEP {step + 1} OF 6</p>
            <h2 id="muchera-tour-title" className="text-lg font-bold tracking-tight">{current.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{current.description}</p>
            {!target && <p className="mt-3 rounded-lg bg-muted/70 px-3 py-2 text-xs leading-relaxed text-muted-foreground">{current.hint} Some workspace tools appear after you sign in.</p>}
            <div className="mt-5 flex items-center justify-between gap-3">
              <button type="button" onClick={() => step === 0 ? finish() : setStep(value => value - 1)} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
                {step === 0 ? "Skip tour" : <><ArrowLeft className="h-4 w-4" /> Back</>}
              </button>
              <button type="button" onClick={() => step === steps.length - 1 ? finish() : setStep(value => value + 1)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                {step === steps.length - 1 ? "Finish tour" : <>Next <ArrowRight className="h-4 w-4" /></>}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
