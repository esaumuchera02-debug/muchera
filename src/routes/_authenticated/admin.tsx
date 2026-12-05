import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Activity, ArrowUpRight, BriefcaseBusiness, CheckCircle2, Clock3, LayoutDashboard, LogOut, Mail, Moon, Search, Settings2, Sparkles, Sun } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StudioDashboard } from "@/components/site/StudioDashboard";
import { StudioProfileForm } from "@/components/site/StudioProfileForm";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>) => ({
    tab: ["overview", "projects", "enquiries", "settings"].includes(String(search.tab)) ? String(search.tab) as AdminTab : "overview" as AdminTab,
  }),
  head: () => ({ meta: [
    { title: "Studio workspace — MUCHERA ORIGIN" },
    { name: "description", content: "Private studio workspace for MUCHERA ORIGIN." },
    { property: "og:title", content: "Studio workspace — MUCHERA ORIGIN" },
    { property: "og:description", content: "Private studio workspace for MUCHERA ORIGIN." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AdminPage,
});

type AdminTab = "overview" | "projects" | "enquiries" | "settings";
const tabs: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "projects", label: "Projects", icon: BriefcaseBusiness },
  { id: "enquiries", label: "Enquiries", icon: Mail },
  { id: "settings", label: "Settings", icon: Settings2 },
];
const enquiryStatuses = ["new", "in progress", "done"] as const;
type Attachment = { path: string; name: string };

function AdminPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { tab } = Route.useSearch();
  const [filter, setFilter] = useState<string>("all");
  const [darkMode, setDarkMode] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("dark"));
  const access = useQuery({ queryKey: ["is-admin"], queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return { isAdmin: false, email: undefined };
    const { data } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
    return { isAdmin: !!data, email: u.user?.email };
  } });
  const list = useQuery({ queryKey: ["enquiries"], enabled: !!access.data?.isAdmin, queryFn: async () => {
    const { data, error } = await supabase.from("service_enquiries").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  } });

  function changeTab(next: AdminTab) {
    void navigate({ to: "/admin", search: (previous) => ({ ...previous, tab: next }), replace: false });
  }
  function toggleTheme() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("muchera-theme", next ? "dark" : "light");
    setDarkMode(next);
  }
  async function signOut() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from("service_enquiries").update({ status }).eq("id", id);
    if (!error) await qc.invalidateQueries({ queryKey: ["enquiries"] });
  }
  async function openFile(a: Attachment) {
    const { data } = await supabase.storage.from("enquiry-files").download(a.path);
    if (!data) return;
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url; link.download = a.name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const enquiries = list.data ?? [];
  const rows = enquiries.filter(r => filter === "all" || r.status === filter);
  const newCount = enquiries.filter(r => r.status === "new").length;
  const activeCount = enquiries.filter(r => r.status === "in progress").length;
  const doneCount = enquiries.filter(r => r.status === "done").length;
  const firstName = access.data?.email?.split("@")[0]?.split(/[._-]/)[0] ?? "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return <div className="admin-shell min-h-screen">
    <header className="admin-topbar sticky top-0 z-40 border-b">
      <div className="admin-topbar-inner mx-auto flex min-h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3"><Logo className="admin-logo" /><span className="hidden h-6 w-px bg-[var(--admin-border)] sm:block" /><span className="hidden text-xs font-semibold tracking-[.14em] text-muted-foreground sm:block">STUDIO</span></div>
        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
          <span className="admin-live hidden items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold sm:inline-flex"><span className="admin-live-dot" />Live</span>
          <label className="admin-search hidden items-center gap-2 rounded-full border px-3 sm:flex"><Search className="h-4 w-4 text-muted-foreground" /><input aria-label="Search workspace" placeholder="Search workspace" className="h-9 w-36 bg-transparent text-xs outline-none placeholder:text-muted-foreground lg:w-48" /></label>
          <Button type="button" variant="outline" size="icon" aria-label={darkMode ? "Switch to light theme" : "Switch to dark theme"} onClick={toggleTheme} className="admin-icon-button h-10 w-10 rounded-full">{darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button>
          <span className="hidden max-w-48 truncate text-xs text-muted-foreground md:block">{access.data?.email}</span>
          <Button variant="outline" size="pill" onClick={signOut} className="admin-signout"><LogOut className="h-4 w-4" /><span className="hidden sm:inline">Sign out</span></Button>
        </div>
      </div>
    </header>

    <div className="mx-auto max-w-[1440px] px-4 pb-24 pt-7 sm:px-6 sm:pt-10 lg:px-8">
      {access.isLoading ? <div className="admin-loading rounded-3xl border p-10 text-center text-sm text-muted-foreground"><Activity className="mx-auto mb-3 h-5 w-5 animate-pulse" />Preparing your workspace…</div> : !access.data?.isAdmin ? <div className="mx-auto my-16 max-w-lg rounded-3xl border bg-card p-8 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-muted"><Settings2 /></div><h2 className="mt-5 font-display text-2xl">Admin access required</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">This account does not have studio admin permissions. Sign in with the studio owner's confirmed account.</p><Button asChild variant="brand" className="mt-6"><Link to="/auth">Go to sign in</Link></Button></div> : <>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--admin-accent)]">MUCHERA ORIGIN / CONTROL ROOM</p><h1 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">{greeting}, {firstName}.</h1><p className="mt-2 text-sm text-muted-foreground">Your studio at a glance. {newCount + activeCount > 0 ? `${newCount + activeCount} enquiries need your attention.` : "You're up to date with incoming enquiries."}</p></div><p className="text-xs text-muted-foreground">Studio workspace</p></div>
        <nav aria-label="Workspace sections" className="admin-tabs sticky top-16 z-30 mb-7 flex gap-1 overflow-x-auto rounded-2xl border p-1.5">
          {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => changeTab(id)} aria-current={tab === id ? "page" : undefined} className={`admin-tab flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-medium ${tab === id ? "is-active" : ""}`}><Icon className="h-4 w-4" />{label}{id === "enquiries" && newCount > 0 && <span className="admin-tab-count">{newCount}</span>}</button>)}
          <span aria-hidden="true" className="admin-tab-indicator" data-active={tab} />
        </nav>
        <div key={tab} className="admin-panel" role="tabpanel" aria-label={tabs.find(t => t.id === tab)?.label}>
          {tab === "overview" && <section>
            <div className="mb-5 flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">OVERVIEW</p><h2 className="mt-1 font-display text-2xl">Your studio pulse</h2></div><span className="admin-live inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs"><span className="admin-live-dot" />Live overview</span></div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: "All enquiries", value: enquiries.length, icon: Mail, note: "Customer requests" },
                { label: "New", value: newCount, icon: Sparkles, note: "Awaiting your reply" },
                { label: "In progress", value: activeCount, icon: Clock3, note: "Being handled" },
                { label: "Completed", value: doneCount, icon: CheckCircle2, note: "Marked as done" },
              ].map(({ label, value, icon: Icon, note }) => <button key={label} type="button" onClick={() => { setFilter(label === "All enquiries" ? "all" : label.toLowerCase()); changeTab("enquiries"); }} className="admin-stat-card rounded-2xl border bg-card p-4 text-left sm:p-5"><span className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Icon className="h-4 w-4" />{label}</span><p className="mt-3 font-display text-3xl tabular-nums">{list.isLoading ? "—" : value}</p><p className="mt-1 text-xs text-muted-foreground">{note}</p></button>)}
            </div>
            <section className="admin-attention mt-6 rounded-2xl border p-5 sm:p-6"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-[var(--admin-accent)]" /><h3 className="font-semibold">Needs your attention</h3></div>{newCount > 0 ? <button type="button" onClick={() => { setFilter("new"); changeTab("enquiries"); }} className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl bg-muted/60 p-3 text-left text-sm"><span>{newCount} new {newCount === 1 ? "enquiry" : "enquiries"} waiting for your reply</span><ArrowUpRight className="h-4 w-4" /></button> : <p className="mt-3 text-sm text-muted-foreground">All caught up. New client requests will appear here.</p>}</section>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display text-xl">Recent enquiries</h3><p className="mt-1 text-sm text-muted-foreground">The latest requests from your clients.</p></div><Button variant="outline" size="pill" onClick={() => changeTab("enquiries")}>View all <ArrowUpRight className="h-4 w-4" /></Button></div>
            {list.isLoading ? <div className="admin-loading mt-4 rounded-2xl border p-8 text-sm text-muted-foreground">Loading recent activity…</div> : enquiries.length === 0 ? <div className="admin-empty mt-4 rounded-2xl border border-dashed p-8 text-center"><p className="font-medium">Your inbox is clear</p><p className="mt-1 text-sm text-muted-foreground">New service enquiries will show up here.</p></div> : <div className="mt-4 grid gap-3 sm:grid-cols-2">{enquiries.slice(0, 4).map(r => <article key={r.id} className="admin-stat-card rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">{r.department}</p><h4 className="mt-1 font-semibold">{r.service_name}</h4><p className="mt-1 text-sm text-muted-foreground">{r.customer_name}</p><span className="mt-3 inline-flex rounded-full border px-2.5 py-1 text-xs capitalize">{r.status}</span></article>)}</div>}
          </section>}
          {tab === "projects" && <StudioDashboard />}
          {tab === "enquiries" && <section aria-labelledby="enquiries-heading">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">INCOMING WORK</p><h2 id="enquiries-heading" className="mt-2 font-display text-2xl sm:text-3xl">Service enquiries</h2><p className="mt-1 text-sm text-muted-foreground">Review requests and keep each customer updated.</p></div><span className="text-sm text-muted-foreground">{rows.length} shown</span></div>
            <nav aria-label="Filter enquiries" className="mt-5 flex gap-2 overflow-x-auto pb-2">{["all", ...enquiryStatuses].map(s => <Button key={s} size="pill" variant={filter === s ? "brand" : "outline"} onClick={() => setFilter(s)} className="shrink-0 capitalize">{s} ({s === "all" ? enquiries.length : enquiries.filter(r => r.status === s).length})</Button>)}</nav>
            {list.isLoading && <p className="py-10 text-sm text-muted-foreground">Loading enquiries…</p>}
            {list.error && <p role="alert" className="py-8 text-sm text-destructive">Enquiries could not be loaded. Refresh the page to try again.</p>}
            {list.data && rows.length === 0 && <div className="admin-empty mt-4 rounded-2xl border border-dashed px-5 py-10 text-center"><p className="font-medium">Nothing in this view</p><p className="mt-1 text-sm text-muted-foreground">New customer enquiries will appear here.</p></div>}
            <div className="mt-4 grid gap-3">{rows.map(r => {
              const files = (r.attachments as Attachment[]) ?? [];
              const details = Object.entries((r.details ?? {}) as Record<string, unknown>).filter(([, v]) => v !== "" && v != null);
              return <article key={r.id} className="admin-stat-card rounded-2xl border bg-card p-4 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-[.16em] text-muted-foreground">{r.department} · {new Date(r.created_at).toLocaleString("en-KE")}</p><h3 className="mt-2 break-words font-display text-xl">{r.service_name}</h3><p className="mt-2 text-sm"><strong>{r.customer_name}</strong><span className="text-muted-foreground"> · </span><a className="underline underline-offset-4" href={`mailto:${r.email}`}>{r.email}</a></p><p className="mt-1 text-sm"><a className="underline underline-offset-4" href={`https://wa.me/${r.phone.replace(/\D/g, "").replace(/^0/, "254")}`} target="_blank" rel="noreferrer">{r.phone}</a></p></div>
                  <select aria-label={`Status for ${r.service_name}`} value={r.status} onChange={e => setStatus(r.id, e.target.value)} className="h-10 w-full rounded-xl border border-line bg-background px-3 text-sm capitalize sm:w-44">{enquiryStatuses.map(s => <option key={s} value={s}>{s}</option>)}</select>
                </div>
                {details.length > 0 && <dl className="mt-4 grid gap-3 rounded-xl bg-muted/60 p-4 text-sm sm:grid-cols-2">{details.map(([k, v]) => <div key={k}><dt className="text-xs capitalize text-muted-foreground">{k.replace(/([A-Z])/g, " $1")}</dt><dd className="mt-1 break-words">{Array.isArray(v) ? v.join(", ") : String(v)}</dd></div>)}</dl>}
                {files.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{files.map(f => <Button key={f.path} size="sm" variant="outline" onClick={() => openFile(f)}>{f.name}</Button>)}</div>}
              </article>;
            })}</div>
          </section>}
          {tab === "settings" && <StudioProfileForm />}
        </div>
      </>}
    </div>
    <nav aria-label="Workspace mobile tabs" className="admin-mobile-tabs">{tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => changeTab(id)} aria-current={tab === id ? "page" : undefined}><Icon className="h-5 w-5" /><span>{label}</span></button>)}</nav>
  </div>;
}
