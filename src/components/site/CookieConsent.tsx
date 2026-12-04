import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
    if (view) panel.current?.focus();
  }, [view]);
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
    <aside aria-label="Privacy choices" className="fixed inset-x-0 bottom-0 z-[80] mx-auto w-full rounded-t-xl border border-line bg-paper px-4 py-3 text-ink shadow-[var(--shadow-soft)] sm:inset-x-4 sm:bottom-4 sm:max-w-2xl sm:rounded-xl sm:p-5 max-h-[45dvh] overflow-y-auto">
      <div ref={panel} tabIndex={-1} className="outline-none">
        <div className="flex items-start justify-between gap-4">
          <h2 className="flex items-center gap-2 font-display text-xl"><ShieldCheck className="h-5 w-5 shrink-0" />{view === "settings" ? "Cookie settings" : "Your privacy matters"}</h2>
          <Button variant="ghost" size="icon" className="shrink-0" aria-label="Close privacy choices" onClick={close}><X /></Button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">We count visits without cookies. If you accept, we also measure clicks.</p>
        <Link to="/privacy" className="mt-2 inline-block text-sm underline underline-offset-4">Privacy policy</Link>
        {view === "settings" ? <>
          <div className="mt-5 flex justify-between gap-4 border-t border-line py-4"><div><h3 className="text-sm font-semibold">Necessary</h3><p className="mt-1 text-sm text-muted-foreground">Remember your choices, unsent basket and sign-in.</p></div><span className="shrink-0 text-xs text-muted-foreground">Always on</span></div>
          <div className="flex items-center justify-between gap-4 border-t border-line py-4"><div><label htmlFor="consent-analytics" className="text-sm font-semibold">Analytics, provided by Lovable</label><p className="mt-1 text-sm text-muted-foreground">Measure clicks to understand visits.</p></div><Switch id="consent-analytics" checked={analytics && !privacySignal} onCheckedChange={setAnalytics} disabled={privacySignal} /></div>
          {privacySignal && <p className="mb-4 text-sm text-muted-foreground">Your browser’s privacy signal applies. Optional tracking stays off.</p>}
          <Button variant="brand" className="w-full" onClick={() => save(analytics && !privacySignal)}>Save preferences</Button>
        </> : <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="brand-outline" className="min-h-11 flex-1" onClick={() => save(true)}>Accept all</Button>
          <Button variant="brand-outline" className="min-h-11 flex-1" onClick={() => save(false)}>Reject all</Button>
          <Button variant="ghost" className="min-h-11 w-full sm:w-auto" onClick={open}>Cookie settings</Button>
        </div>}
      </div>
    </aside>
  }</CookieContext.Provider>;
}
