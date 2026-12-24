import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronLeft, Palette, RefreshCw, Save, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { WrappedTheme } from "@/components/site/WrappedStories";

export const Route = createFileRoute("/_authenticated/admin/wrapped-studio")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Annual Wrapped Studio" }, { name: "robots", content: "noindex" }] }),
  component: WrappedStudio,
});

type ThemeDraft = WrappedTheme & { year: number; status: "draft" | "approved" };
const BRAND = undefined; // replaced per repository below

function WrappedStudio() {
  const brand = "BRAND_PLACEHOLDER";
  const [year, setYear] = useState(() => {
    const requested = Number(new URLSearchParams(window.location.search).get("year"));
    return Number.isInteger(requested) && requested >= 2020 && requested <= 2100 ? requested : new Date().getFullYear() + (new Date().getMonth() >= 11 ? 1 : 0);
  });
  const [draft, setDraft] = useState<ThemeDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [notice, setNotice] = useState("");

  const recommendations = useMemo(() => {
    const sets = brand === "MUCHERA ORIGIN"
      ? [
          { edition: "The New Canvas Edition", deep: "#111014", pale: "#fff8f0", accent: "#7c3aed", pop: "#f59e0b", sun: "#f4d9a5", font: "Plus Jakarta Sans" },
          { edition: "The After Hours Edition", deep: "#100d1b", pale: "#f5efff", accent: "#a78bfa", pop: "#ec4899", sun: "#fbbf24", font: "Plus Jakarta Sans" },
          { edition: "The Origin Edition", deep: "#141218", pale: "#fff5f0", accent: "#e5196f", pop: "#00a7d8", sun: "#ffd21f", font: "Plus Jakarta Sans" },
        ]
      : [
          { edition: "The Signal Edition", deep: "#071522", pale: "#effaff", accent: "#0284c7", pop: "#22d3ee", sun: "#fbbf24", font: "Plus Jakarta Sans" },
          { edition: "The Circuit Edition", deep: "#061522", pale: "#eaf8ff", accent: "#2563eb", pop: "#14b8a6", sun: "#facc15", font: "Plus Jakarta Sans" },
          { edition: "The Blue Hour Edition", deep: "#071a33", pale: "#f0f8ff", accent: "#0ea5e9", pop: "#6366f1", sun: "#f8c65b", font: "Plus Jakarta Sans" },
        ];
    return sets[(year + (brand === "MUCHERA ORIGIN" ? 1 : 2)) % sets.length]!;
  }, [brand, year]);

  const update = (key: keyof WrappedTheme, value: string) => setDraft(current => current ? { ...current, [key]: value, status: "draft" } : current);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) { if (active) { setAllowed(false); setLoading(false); } return; }
      const { data: role } = await supabase.rpc("has_role", { _user_id: user.user.id, _role: "admin" });
      if (!active) return;
      if (role !== true) { setAllowed(false); setLoading(false); return; }
      setAllowed(true);
      const { data, error } = await supabase.from("wrapped_themes").select("year,theme,status").eq("year", year).maybeSingle();
      if (!active) return;
      if (error) setNotice("Could not load the saved edition. You can still create a new draft.");
      const base = data?.theme as Partial<WrappedTheme> | undefined;
      setDraft({ brand, year, status: data?.status === "approved" ? "approved" : "draft", ...(base ?? recommendations) } as ThemeDraft);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [brand, year, recommendations]);

  const recommend = () => {
    setDraft({ brand, year, status: "draft", ...recommendations });
    setNotice("A fresh recommendation is ready. Adjust any detail before saving.");
  };

  const persist = async (status: "draft" | "approved") => {
    if (!draft || saving) return;
    setSaving(true); setNotice("");
    const { error } = await supabase.from("wrapped_themes").upsert({
      year, theme: { brand, edition: draft.edition, font: draft.font, deep: draft.deep, pale: draft.pale, accent: draft.accent, pop: draft.pop, sun: draft.sun },
      status, updated_at: new Date().toISOString(),
    }, { onConflict: "year" });
    setSaving(false);
    if (error) { setNotice("Could not save this edition. Check the database migration and try again."); return; }
    setDraft({ ...draft, status });
    setNotice(status === "approved" ? "Edition approved. The public Wrapped will now use this theme." : "Draft saved. It is not visible to customers yet.");
  };

  if (loading) return <main className="mx-auto max-w-5xl p-6">Loading Wrapped Studio…</main>;
  if (!allowed) return <main className="mx-auto max-w-xl p-8"><h1 className="text-2xl font-bold">Admin access required</h1><p className="mt-2 text-muted-foreground">This workspace is restricted to authorised administrators.</p><Link to="/admin" className="mt-5 inline-flex underline">Return to admin</Link></main>;
  if (!draft) return null;

  const fields: { key: keyof WrappedTheme; label: string; type?: string }[] = [
    { key: "edition", label: "Edition name" }, { key: "font", label: "Font family" },
    { key: "deep", label: "Main background", type: "color" }, { key: "pale", label: "Paper / light surface", type: "color" },
    { key: "accent", label: "Primary accent", type: "color" }, { key: "pop", label: "Secondary accent", type: "color" }, { key: "sun", label: "Highlight colour", type: "color" },
  ];

  return <main className="min-h-screen bg-background px-4 py-7 text-foreground md:px-8">
    <div className="mx-auto max-w-6xl">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div><Link to="/admin" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="h-4 w-4"/> Admin dashboard</Link><p className="mt-4 text-xs font-bold uppercase tracking-[.22em] text-primary">{brand} · annual edition</p><h1 className="mt-2 text-3xl font-black md:text-4xl">Wrapped Studio</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Shape the next 10-slide customer story. Recommendations are a starting point; you make the final call.</p></div>
        <div className="flex items-center gap-2 rounded-full border px-3 py-2"><label htmlFor="wrapped-year" className="text-xs text-muted-foreground">Edition</label><input id="wrapped-year" type="number" min="2020" max="2100" value={year} onChange={e => { setLoading(true); setYear(Number(e.target.value)); }} className="w-20 bg-transparent text-sm font-bold outline-none"/></div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
        <section className="space-y-5 rounded-3xl border bg-card p-5 md:p-7">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Theme direction</h2><p className="text-sm text-muted-foreground">A new visual identity for {year}.</p></div><button type="button" onClick={recommend} className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold"><Sparkles className="h-4 w-4"/> Recommend a theme</button></div>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(field => <label key={field.key} className="block text-sm font-semibold">{field.label}{field.type === "color" ? <div className="mt-2 flex items-center gap-3 rounded-xl border p-2"><input aria-label={field.label} type="color" value={String(draft[field.key])} onChange={e => update(field.key, e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border-0 bg-transparent"/> <span className="font-mono text-xs text-muted-foreground">{String(draft[field.key])}</span></div> : <input value={String(draft[field.key] ?? "")} onChange={e => update(field.key, e.target.value)} className="mt-2 w-full rounded-xl border bg-background px-3 py-3 text-sm font-normal"/>}</label>)}
          </div>
          <div className="flex flex-wrap gap-2 border-t pt-5"><button type="button" disabled={saving} onClick={() => void persist("draft")} className="inline-flex items-center gap-2 rounded-full border px-4 py-3 text-sm font-bold disabled:opacity-50"><Save className="h-4 w-4"/> {saving ? "Saving…" : "Save draft"}</button><button type="button" disabled={saving} onClick={() => void persist("approved")} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50"><Check className="h-4 w-4"/> Approve edition</button></div>
          {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
          <p className="text-xs leading-5 text-muted-foreground">Approving replaces the active public theme for this year only. Previous years remain saved. You can edit and re-approve this edition later.</p>
        </section>
        <section className="space-y-5">
          <div className="overflow-hidden rounded-3xl border p-5 shadow-sm" style={{ background: draft.deep, color: draft.pale }}>
            <div className="flex items-center justify-between"><span className="text-xs font-bold tracking-[.2em]">{brand}</span><span className="rounded-full px-3 py-1 text-[10px] font-bold" style={{ background: draft.sun, color: draft.deep }}>{year} EDITION</span></div>
            <div className="mt-12 rounded-2xl p-6" style={{ background: draft.pale, color: draft.deep }}><p className="text-xs font-bold uppercase tracking-[.2em]" style={{ color: draft.accent }}>Your year, in print</p><h2 className="mt-3 text-4xl font-black leading-tight">{draft.edition}</h2><p className="mt-3 text-sm opacity-75">Ten slides. Your moments. Your story.</p><div className="mt-8 flex gap-2">{[draft.accent,draft.pop,draft.sun,draft.deep].map(c=><span key={c} className="h-3 flex-1 rounded-full" style={{background:c}}/>)}</div></div>
            <p className="mt-5 text-xs opacity-65">Preview card · {draft.font}</p>
          </div>
          <div className="rounded-3xl border bg-card p-5"><div className="flex items-center gap-2"><Palette className="h-4 w-4"/><h3 className="font-bold">Slide palette preview</h3></div><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{["01 · Intro","02 · Activity","03 · Your stats","04 · Top services","05 · Your rhythm","06 · Monthly story"].map((label,i)=><div key={label} className="flex aspect-[4/5] flex-col justify-between rounded-xl p-3 text-xs font-bold" style={{background:[draft.deep,draft.pale,draft.accent,draft.pop,draft.sun,draft.deep][i],color:[draft.pale,draft.deep,"#fff",draft.deep,draft.deep,draft.pale][i]}}><span>{label}</span><span className="text-[10px] opacity-70">{draft.edition}</span></div>)}</div></div>
        </section>
      </div>
    </div>
  </main>;
}
