import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, X } from "lucide-react";
import { wrappedSeason, wrappedTeaserYear } from "@/lib/wrapped-year";
import { supabase } from "@/integrations/supabase/client";

/** One annual campaign banner (Dec–Jan), preceded by a quiet November teaser. */
export function WrappedPromoBanner() {
  const [campaign, setCampaign] = useState<{ year: number; mode: "live" | "teaser" } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user || !active) return;
      const { data: role } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
      if (active) setIsAdmin(role === true);
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const season = wrappedSeason();
    if (season !== null) {
      try {
        if (window.localStorage.getItem(`muchera-wrapped-dismissed-${season}`)) return;
      } catch {
        // Storage can be unavailable; show the annual banner anyway.
      }
      setCampaign({ year: season, mode: "live" });
      return;
    }
    const teaser = wrappedTeaserYear();
    if (teaser !== null) setCampaign({ year: teaser, mode: "teaser" });
  }, []);

  if (!campaign) return null;
  if (campaign.mode === "teaser") {
    return (
      <>
        {isAdmin && (
          <aside aria-label={`Owner reminder to prepare ${campaign.year} Wrapped`} className="mx-auto w-full max-w-5xl px-4 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
              <div><p className="font-bold text-foreground">Your upcoming Wrapped edition needs a refresh.</p><p className="mt-1 text-muted-foreground">Review the {campaign.year} theme, story copy and data before the December 1 launch.</p></div>
              <a href={`/admin/wrapped-studio?year=${campaign.year}`} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background">Prepare edition <ChevronRight className="h-3.5 w-3.5" /></a>
            </div>
          </aside>
        )}
        <aside aria-label={`Wrapped announcement for ${campaign.year}`} className="mx-auto w-full max-w-5xl px-4 pt-3">
        <div className="flex items-center gap-3 rounded-xl border border-current/10 bg-muted/45 px-4 py-3 text-sm">
          <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: "#e5196f" }} />
          <p className="min-w-0 text-muted-foreground"><span className="font-semibold text-foreground">Your {campaign.year} story is printing…</span> drops Dec 1.</p>
        </div>
        </aside>
      </>
    );
  }

  const dismiss = () => {
    try {
      window.localStorage.setItem(`muchera-wrapped-dismissed-${campaign.year}`, "1");
    } catch {
      // Without storage the banner returns on the next visit.
    }
    setCampaign(null);
  };

  return (
    <aside aria-label={`Muchera Origin Wrapped ${campaign.year}`} className="mx-auto w-full max-w-5xl px-4 pb-4 pt-6">
      <div className="rounded-[20px] p-[3px]" style={{ background: "linear-gradient(105deg,#00a7d8,#00a7d8 45%,#e5196f 55%,#e5196f)", boxShadow: "0 8px 30px #00a7d855" }}>
        <div className="relative overflow-hidden rounded-[17px] px-5 py-5 text-white" style={{ background: "#141218" }}>
          <span aria-hidden className="pointer-events-none absolute right-3 top-10 select-none text-[96px] font-black leading-none" style={{ color: "transparent", WebkitTextStroke: "1px rgba(255,255,255,.3)" }}>{campaign.year}</span>
          <span aria-hidden className="absolute -bottom-12 -right-8 h-32 w-32 rounded-full opacity-90" style={{ background: "#00a7d8" }} />
          <p className="relative mb-2 w-fit rounded-md bg-white px-2.5 py-0.5 text-xs font-bold text-neutral-900">New</p>
          <p className="relative text-lg font-extrabold">Your {campaign.year} Muchera Wrapped is here</p>
          <p className="relative mt-1 text-sm text-white/90">Cheki how your year went</p>
          <Link to="/wrapped" className="relative mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-neutral-900">
            See your story <ChevronRight className="h-4 w-4" />
          </Link>
          <button type="button" onClick={dismiss} aria-label="Hide Wrapped card" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white text-neutral-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
