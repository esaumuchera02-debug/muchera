import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/site/SectionLabel";
import { StudioDashboard } from "@/components/site/StudioDashboard";
import { StudioProfileForm } from "@/components/site/StudioProfileForm";

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Enquiries admin — MUCHERA ORIGIN" },
    { name: "description", content: "Private dashboard for MUCHERA ORIGIN customer enquiries." },
    { property: "og:title", content: "Enquiries admin — MUCHERA ORIGIN" },
    { property: "og:description", content: "Private dashboard for MUCHERA ORIGIN customer enquiries." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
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
    await supabase.from("service_enquiries").update({ status }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["enquiries"] });
  }
  async function openFile(a: Attachment) {
    const { data } = await supabase.storage.from("enquiry-files").download(a.path);
    if (!data) return;
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url; link.download = a.name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const rows = (list.data ?? []).filter(r => filter === "all" || r.status === filter);
  return <section className="container-x py-12 sm:py-16">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><SectionLabel>Studio admin</SectionLabel><h1 className="mt-4 font-display text-4xl sm:text-5xl">Studio dashboard</h1></div>
      <div className="flex items-center gap-3 text-sm text-muted-foreground"><span>{access.data?.email}</span><Button variant="brand-outline" size="pill" onClick={signOut}>Sign out</Button></div>
    </div>
    {access.isLoading ? <p className="mt-10 text-muted-foreground">Loading…</p> : !access.data?.isAdmin ? <p className="mt-10 max-w-lg text-muted-foreground">This account does not have admin access. Sign in with the studio owner's confirmed email.</p> : <>
      <StudioDashboard />
      <StudioProfileForm />
      <h2 className="mt-16 font-display text-3xl">Service enquiries</h2>
      <nav className="mt-8 flex flex-wrap gap-2">{["all", ...enquiryStatuses].map(s => <Button key={s} size="pill" variant={filter === s ? "brand" : "brand-outline"} onClick={() => setFilter(s)} className="capitalize">{s} ({s === "all" ? list.data?.length ?? 0 : list.data?.filter(r => r.status === s).length ?? 0})</Button>)}</nav>
      {list.isLoading && <p className="mt-8 text-muted-foreground">Loading enquiries…</p>}
      {list.data && rows.length === 0 && <p className="mt-8 text-muted-foreground">No enquiries here yet.</p>}
      <div className="mt-8 space-y-4">{rows.map(r => {
        const files = (r.attachments as Attachment[]) ?? [];
        const details = Object.entries((r.details ?? {}) as Record<string, unknown>).filter(([, v]) => v !== "" && v != null);
        return <article key={r.id} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs uppercase tracking-widest text-muted-foreground">{r.department} · {new Date(r.created_at).toLocaleString("en-KE")}</p><h2 className="mt-1 font-display text-xl">{r.service_name}</h2></div>
            <select aria-label="Status" value={r.status} onChange={e => setStatus(r.id, e.target.value)} className="rounded-full border border-border bg-background px-3 py-1.5 text-sm capitalize">{enquiryStatuses.map(s => <option key={s} value={s}>{s}</option>)}</select>
          </div>
          <p className="mt-3 text-sm"><strong>{r.customer_name}</strong> · <a className="underline" href={`mailto:${r.email}`}>{r.email}</a> · <a className="underline" href={`https://wa.me/${r.phone.replace(/\D/g, "").replace(/^0/, "254")}`} target="_blank" rel="noreferrer">{r.phone}</a></p>
          {details.length > 0 && <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">{details.map(([k, v]) => <div key={k}><dt className="text-xs capitalize text-muted-foreground">{k.replace(/([A-Z])/g, " $1")}</dt><dd className="break-words">{Array.isArray(v) ? v.join(", ") : String(v)}</dd></div>)}</dl>}
          {files.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{files.map(f => <Button key={f.path} size="sm" variant="outline" onClick={() => openFile(f)}>{f.name}</Button>)}</div>}
        </article>;
      })}</div>
    </>}
  </section>;
}
