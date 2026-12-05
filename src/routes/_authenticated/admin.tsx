import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, CheckCircle2, Clock3, LayoutDashboard, LogOut, Mail, Settings2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StudioDashboard } from "@/components/site/StudioDashboard";
import { StudioProfileForm } from "@/components/site/StudioProfileForm";

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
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

const enquiryStatuses = ["new", "in progress", "done"] as const;
type Attachment = { path: string; name: string };

function AdminPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("all");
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

  return <div className="container-x py-6 sm:py-10">
    <header className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">MUCHERA ORIGIN / STUDIO</p>
        <div className="mt-2 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-foreground text-background"><Sparkles className="h-5 w-5" /></span><div><h1 className="font-display text-3xl sm:text-4xl">Studio workspace</h1><p className="mt-1 text-sm text-muted-foreground">Your business, projects and client requests in one place.</p></div></div>
      </div>
      <div className="flex flex-wrap items-center gap-3"><span className="max-w-[220px] truncate text-sm text-muted-foreground">{access.data?.email}</span><Button variant="outline" size="pill" onClick={signOut}><LogOut className="h-4 w-4" />Sign out</Button></div>
    </header>

    {access.isLoading ? <div className="py-20 text-center text-sm text-muted-foreground">Preparing your workspace…</div> : !access.data?.isAdmin ? <div className="mx-auto my-16 max-w-lg rounded-3xl border border-line bg-card p-8 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-paper-2"><Settings2 /></div><h2 className="mt-5 font-display text-2xl">Admin access required</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">This account does not have studio admin permissions. Sign in with the studio owner's confirmed account.</p><Button asChild variant="brand" className="mt-6"><Link to="/auth">Go to sign in</Link></Button></div> : <>
      <nav aria-label="Workspace sections" className="sticky top-0 z-20 -mx-1 mt-4 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-background/90 p-1.5 backdrop-blur-xl">
        <a href="#overview" className="flex shrink-0 items-center gap-2 rounded-xl bg-foreground px-3 py-2 text-xs font-semibold text-background"><LayoutDashboard className="h-4 w-4" />Overview</a>
        <a href="#client-projects" className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-paper-2 hover:text-foreground"><BriefcaseBusiness className="h-4 w-4" />Projects</a>
        <a href="#service-enquiries" className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-paper-2 hover:text-foreground"><Mail className="h-4 w-4" />Enquiries</a>
        <a href="#studio-settings" className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-paper-2 hover:text-foreground"><Settings2 className="h-4 w-4" />Settings</a>
      </nav>

      <main id="overview" className="scroll-mt-24 pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">OVERVIEW</p><h2 className="mt-2 font-display text-2xl sm:text-3xl">Good to have you back.</h2></div><p className="text-sm text-muted-foreground">A live view of your studio activity</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><span className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Mail className="h-4 w-4" />All enquiries</span><p className="mt-3 font-display text-3xl tabular-nums">{list.isLoading ? "—" : enquiries.length}</p><p className="mt-1 text-xs text-muted-foreground">Customer requests</p></div>
          <div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><span className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Sparkles className="h-4 w-4" />New</span><p className="mt-3 font-display text-3xl tabular-nums">{list.isLoading ? "—" : newCount}</p><p className="mt-1 text-xs text-muted-foreground">Need your attention</p></div>
          <div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><span className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Clock3 className="h-4 w-4" />In progress</span><p className="mt-3 font-display text-3xl tabular-nums">{list.isLoading ? "—" : activeCount}</p><p className="mt-1 text-xs text-muted-foreground">Being handled</p></div>
          <div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><span className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><CheckCircle2 className="h-4 w-4" />Completed</span><p className="mt-3 font-display text-3xl tabular-nums">{list.isLoading ? "—" : doneCount}</p><p className="mt-1 text-xs text-muted-foreground">Marked as done</p></div>
        </div>
      </main>

      <div id="client-projects" className="scroll-mt-28"><StudioDashboard /></div>

      <section id="service-enquiries" aria-labelledby="enquiries-heading" className="mt-14 scroll-mt-28 border-t border-line pt-9">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">INCOMING WORK</p><h2 id="enquiries-heading" className="mt-2 font-display text-2xl sm:text-3xl">Service enquiries</h2><p className="mt-1 text-sm text-muted-foreground">Review requests and keep each customer updated.</p></div><span className="text-sm text-muted-foreground">{rows.length} shown</span></div>
        <nav aria-label="Filter enquiries" className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {["all", ...enquiryStatuses].map(s => <Button key={s} size="pill" variant={filter === s ? "brand" : "outline"} onClick={() => setFilter(s)} className="shrink-0 capitalize">{s} ({s === "all" ? enquiries.length : enquiries.filter(r => r.status === s).length})</Button>)}
        </nav>
        {list.isLoading && <p className="py-10 text-sm text-muted-foreground">Loading enquiries…</p>}
        {list.error && <p role="alert" className="py-8 text-sm text-destructive">Enquiries could not be loaded. Refresh the page to try again.</p>}
        {list.data && rows.length === 0 && <div className="mt-4 rounded-2xl border border-dashed border-line px-5 py-10 text-center"><p className="font-medium">Nothing in this view</p><p className="mt-1 text-sm text-muted-foreground">New customer enquiries will appear here.</p></div>}
        <div className="mt-4 grid gap-3">
          {rows.map(r => {
            const files = (r.attachments as Attachment[]) ?? [];
            const details = Object.entries((r.details ?? {}) as Record<string, unknown>).filter(([, v]) => v !== "" && v != null);
            return <article key={r.id} className="rounded-2xl border border-line bg-card p-4 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{r.department} · {new Date(r.created_at).toLocaleString("en-KE")}</p><h3 className="mt-2 break-words font-display text-xl">{r.service_name}</h3><p className="mt-2 text-sm"><strong>{r.customer_name}</strong><span className="text-muted-foreground"> · </span><a className="underline underline-offset-4" href={`mailto:${r.email}`}>{r.email}</a></p><p className="mt-1 text-sm"><a className="underline underline-offset-4" href={`https://wa.me/${r.phone.replace(/\D/g, "").replace(/^0/, "254")}`} target="_blank" rel="noreferrer">{r.phone}</a></p></div>
                <select aria-label={`Status for ${r.service_name}`} value={r.status} onChange={e => setStatus(r.id, e.target.value)} className="h-10 w-full rounded-xl border border-line bg-background px-3 text-sm capitalize sm:w-44">{enquiryStatuses.map(s => <option key={s} value={s}>{s}</option>)}</select>
              </div>
              {details.length > 0 && <dl className="mt-4 grid gap-3 rounded-xl bg-paper-2/60 p-4 text-sm sm:grid-cols-2">{details.map(([k, v]) => <div key={k}><dt className="text-xs capitalize text-muted-foreground">{k.replace(/([A-Z])/g, " $1")}</dt><dd className="mt-1 break-words">{Array.isArray(v) ? v.join(", ") : String(v)}</dd></div>)}</dl>}
              {files.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{files.map(f => <Button key={f.path} size="sm" variant="outline" onClick={() => openFile(f)}>{f.name}</Button>)}</div>}
            </article>;
          })}
        </div>
      </section>

      <div id="studio-settings" className="scroll-mt-28"><StudioProfileForm /></div>
    </>}
  </div>;
}
