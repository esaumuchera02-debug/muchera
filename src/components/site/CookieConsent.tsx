import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type KeyboardEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { needsAnswer, onConsentChange, readChoice, saveChoices } from "@/lib/consent";

const CookieContext = createContext<(() => void) | null>(null);
export function CookieSettingsLink() {
  const open = useContext(CookieContext);
  return <Button variant="link" onClick={() => open?.()} className="h-auto p-0 text-sm text-silver">Cookie settings</Button>;
}
export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<"banner" | "settings" | null>(null);
  const [analytics, setAnalytics] = useState(false);
  const [privacySignal, setPrivacySignal] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const sync = () => {
    setAnalytics(readChoice("analytics") === "granted");
    setPrivacySignal((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
  };
  useEffect(() => {
    let active = true;
    sync();
    void needsAnswer(["analytics"]).then(required => { if (active && required) setView("banner"); });
    const unsubscribe = onConsentChange(() => {
      sync();
      void needsAnswer(["analytics"]).then(required => { if (active && !required) setView(null); });
    });
    return () => { active = false; unsubscribe(); };
  }, []);
  useEffect(() => {
    if (view) {
      panel.current?.focus();
      panel.current?.querySelector<HTMLElement>("button, a, input")?.focus();
    }
  }, [view]);
  function trapFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !panel.current) return;
    const nodes = Array.from(panel.current.querySelectorAll<HTMLElement>(`button:not([disabled]), a[href], input:not([disabled])`));
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  function close() {
    setView(null);
    returnFocus.current?.focus();
  }
  function save(accepted: boolean) {
    saveChoices({ analytics: accepted ? "granted" : "denied" });
    close();
  }
  function open() {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sync();
    setView("settings");
  }
  return <CookieContext.Provider value={open}>{children}{view &&
    <aside aria-label="Privacy choices" className="fixed inset-x-0 bottom-0 z-[80] mx-auto w-full rounded-t-xl border border-line bg-paper px-3 py-2.5 text-ink shadow-[var(--shadow-soft)] sm:inset-x-4 sm:bottom-4 sm:max-w-2xl sm:rounded-xl sm:p-5 max-h-[45dvh] overflow-y-auto">
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="privacy-choice-title" onKeyDown={trapFocus} className="outline-none">
        <div className="flex items-start justify-between gap-4">
          <h2 id="privacy-choice-title" className="flex items-center gap-2 font-display text-base sm:text-xl"><ShieldCheck className="h-5 w-5 shrink-0" />{view === "settings" ? "Cookie settings" : "Your privacy matters"}</h2>
          <Button variant="ghost" size="icon" className="shrink-0" aria-label={view === "banner" ? "Reject optional and close" : "Close cookie settings"} onClick={view === "banner" ? () => save(false) : close}><X /></Button>
        </div>
        <p className="mt-1 text-xs leading-snug text-muted-foreground sm:mt-3 sm:text-sm sm:leading-relaxed">{view === "banner" ? "Essential storage runs the site. Optional analytics measures clicks; rejecting it won’t limit our services." : "Essential browser storage supports the website and your preferences. Optional analytics measures interactions such as clicks. You can accept, reject or customise it without affecting access to our services."}</p>
        <div className="mt-1 flex flex-wrap gap-4 text-xs sm:mt-2 sm:text-sm"><Link to="/privacy" className="underline underline-offset-4">Privacy policy</Link><Link to="/cookies" className="underline underline-offset-4">Cookie policy</Link></div>
        {view === "settings" ? <>
          <div className="mt-5 flex justify-between gap-4 border-t border-line py-4"><div><h3 className="text-sm font-semibold">Essential storage</h3><p className="mt-1 text-sm text-muted-foreground">Remember your choices, unsent basket, unsent briefs and sign-in.</p></div><span className="shrink-0 text-xs text-muted-foreground">Always active</span></div>
          <div className="flex items-center justify-between gap-4 border-t border-line py-4"><div><label htmlFor="consent-analytics" className="text-sm font-semibold">Optional analytics</label><p className="mt-1 text-sm text-muted-foreground">Measures interactions such as clicks to improve the website.</p></div><Switch id="consent-analytics" checked={analytics && !privacySignal} onCheckedChange={setAnalytics} disabled={privacySignal} /></div>
          {privacySignal && <p className="mb-4 text-sm text-muted-foreground">Your browser’s privacy signal applies. Optional tracking stays off.</p>}
          <div className="flex flex-col gap-3 sm:flex-row"><Button variant="brand-outline" className="min-h-11 flex-1" onClick={() => save(false)}>Reject optional</Button><Button variant="brand-outline" className="min-h-11 flex-1" onClick={() => save(analytics && !privacySignal)}>Save preferences</Button></div>
        </> : <div className="mt-2 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-3">
          <Button variant="brand-outline" className="min-h-11 px-1 text-xs sm:px-4 sm:text-sm" onClick={() => save(true)}>Accept optional</Button>
          <Button variant="brand-outline" className="min-h-11 px-1 text-xs sm:px-4 sm:text-sm" onClick={() => save(false)}>Reject optional</Button>
          <Button variant="brand-outline" className="min-h-11 px-1 text-xs sm:px-4 sm:text-sm" onClick={open}>Customise</Button>
        </div>}
      </div>
    </aside>
  }</CookieContext.Provider>;
}
