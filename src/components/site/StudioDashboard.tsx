import { useState } from "react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Mail, Send, FolderKanban, Clock3, CheckCircle2, CircleDashed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { serviceCatalog } from "@/lib/service-catalog";
import { projectStatuses, projectStatusLabels, projectUpdateInput, deliveryFileSchema } from "@/lib/project-schemas";
import { updateProject } from "@/lib/projects.functions";
import { paymentPreferenceLabel, paymentStageLabel, paymentStageLabels, paymentStages, paymentStageSchema, type PaymentStage } from "@/lib/creative-payments";

type Status = typeof projectStatuses[number];
const studioProjectsQuery = queryOptions({
  queryKey: ["projects", "studio-dashboard"],
  queryFn: async () => {
    const { data, error } = await supabase.from("client_projects").select("id,title,service_slug,status,progress_note,delivery_files,payment_preference,payment_stage,contact_name,contact_email,created_at,updated_at").order("updated_at", { ascending: false }).limit(200);
    if (error) throw error;
    return data;
  },
});
type Project = { id: string; title: string; service_slug: string; status: string; progress_note: string; delivery_files: unknown; payment_preference: string; payment_stage: string; contact_name: string; contact_email: string; created_at: string; updated_at: string };
const isStatus = (s: string): s is Status => (projectStatuses as readonly string[]).includes(s);
const label = (s: string) => (isStatus(s) ? projectStatusLabels[s] : s);

function ReplyForm({ project, onDone }: { project: Project; onDone: () => void }) {
  const client = useQueryClient();
  const save = useServerFn(updateProject);
  const [status, setStatus] = useState<Status>(isStatus(project.status) ? project.status : "submitted");
  const [note, setNote] = useState("");
  const [paymentStage, setPaymentStage] = useState<PaymentStage>(() => { const parsed = paymentStageSchema.safeParse(project.payment_stage); return parsed.success ? parsed.data : "not_agreed"; });
  const [error, setError] = useState("");
  const files = deliveryFileSchema.array().safeParse(project.delivery_files).data ?? [];
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async (result) => {
      await client.invalidateQueries({ queryKey: ["projects"] });
      if (result.emailStatus === "sent") toast.success("Reply saved and email sent to the client.");
      else if (result.emailStatus === "suppressed") toast.warning("Reply saved. This client cannot receive app emails, so no email was sent.");
      else if (result.emailStatus === "failed") toast.warning("Reply saved, but the email could not be sent. Do not repost the reply; contact the client directly.");
      else toast.success("Project update saved.");
      setNote(""); onDone();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "The reply could not be sent."),
  });
  return <form className="mt-5 space-y-4 border-t border-line pt-5" onSubmit={(e) => {
    e.preventDefault(); setError("");
    if (note.trim().length < 2) { setError("Write a reply for the client."); return; }
    const parsed = projectUpdateInput.safeParse({ id: project.id, status, progress_note: note, delivery_files: files, payment_stage: paymentStage });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the reply."); return; }
    mutation.mutate({ data: parsed.data });
  }}>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-medium">Project status<select value={status} onChange={(e) => isStatus(e.target.value) && setStatus(e.target.value)} className="mt-2 block h-11 w-full rounded-xl border border-line bg-background px-3 text-sm">{projectStatuses.map((s) => <option key={s} value={s}>{projectStatusLabels[s]}</option>)}</select></label>
      <label className="block text-sm font-medium">Payment stage<select value={paymentStage} onChange={(e) => { const parsed = paymentStageSchema.safeParse(e.target.value); if (parsed.success) setPaymentStage(parsed.data); }} className="mt-2 block h-11 w-full rounded-xl border border-line bg-background px-3 text-sm">{paymentStages.map((stage) => <option key={stage} value={stage}>{paymentStageLabels[stage]}</option>)}</select></label>
    </div>
    <p className="text-xs text-muted-foreground">Payment stage records progress only; no payment is processed or verified here.</p>
    <label className="block text-sm font-medium">Message to {project.contact_name}<Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={3000} rows={4} placeholder="Share a progress update or ask for anything you need." className="mt-2" /></label>
    <p className="text-xs text-muted-foreground">This message will appear in the client's project timeline.</p>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button type="submit" variant="brand" size="pill" disabled={mutation.isPending}><Send className="h-4 w-4" />{mutation.isPending ? "Sending…" : "Send update"}</Button><Button type="button" variant="ghost" size="pill" onClick={onDone}>Cancel</Button></div>
  </form>;
}

export function StudioDashboard() {
  const query = useQuery(studioProjectsQuery);
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [replying, setReplying] = useState<string | null>(null);
  const projects = query.data ?? [];
  const rows = projects.filter((p) => filter === "all" || p.status === filter);
  const count = (s: Status) => projects.filter((p) => p.status === s).length;
  const active = projects.filter(p => !["delivered", "completed", "cancelled"].includes(p.status)).length;
  const stats = [
    { label: "Total projects", value: projects.length, icon: FolderKanban },
    { label: "Active work", value: active, icon: Clock3 },
    { label: "Delivered", value: count("delivered" as Status), icon: CheckCircle2 },
  ];
  return <section aria-labelledby="studio-projects" className="mt-12 scroll-mt-28">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">WORK IN PROGRESS</p><h2 id="studio-projects" className="mt-2 font-display text-2xl sm:text-3xl">Client projects</h2><p className="mt-1 text-sm text-muted-foreground">Keep every brief moving and every client in the loop.</p></div><span className="text-sm text-muted-foreground">{projects.length} total records</span></div>
    <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
      {stats.map(({ label: title, value, icon: Icon }) => <div key={title} className="rounded-2xl border border-line bg-card p-3 sm:p-5"><div className="flex items-center gap-2 text-muted-foreground"><Icon className="h-4 w-4" /><span className="text-[11px] font-medium sm:text-xs">{title}</span></div><p className="mt-3 font-display text-2xl tabular-nums sm:text-3xl">{query.isLoading ? "—" : value}</p></div>)}
    </div>
    <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter projects">
      {(["all", ...projectStatuses] as const).map((s) => <Button key={s} size="pill" variant={filter === s ? "brand" : "outline"} onClick={() => setFilter(s)} className="shrink-0">{s === "all" ? `All · ${projects.length}` : `${projectStatusLabels[s]} · ${count(s)}`}</Button>)}
    </div>
    {query.isLoading && <p className="py-10 text-sm text-muted-foreground">Loading client projects…</p>}
    {query.error && <p role="alert" className="rounded-2xl border border-destructive/30 p-5 text-sm text-destructive">Projects could not be loaded. Refresh to try again.</p>}
    {query.data && rows.length === 0 && <div className="rounded-2xl border border-dashed border-line px-5 py-12 text-center"><CircleDashed className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 font-medium">No projects in this view</p><p className="mt-1 text-sm text-muted-foreground">Try another status filter or check back when a new brief arrives.</p></div>}
    <div className="mt-4 grid gap-3 xl:grid-cols-2">
      {rows.map((p) => (
        <article key={p.id} className="group rounded-2xl border border-line bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/[0.04] sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><span className="inline-flex rounded-full bg-paper-2 px-3 py-1 text-xs font-semibold">{label(p.status)}</span><h3 className="mt-3 break-words font-display text-xl">{p.title}</h3><p className="mt-1 text-sm text-muted-foreground">{serviceCatalog.find((s) => s.slug === p.service_slug)?.name ?? "Studio project"}</p></div>
            <Button asChild variant="ghost" size="icon" aria-label={`Open ${p.title}`}><Link to="/projects/$project" params={{ project: p.id }}><ArrowUpRight /></Link></Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm"><div className="min-w-0"><p className="truncate font-medium">{p.contact_name}</p><a className="block max-w-full truncate text-xs text-muted-foreground underline-offset-4 hover:underline" href={`mailto:${p.contact_email}`}>{p.contact_email}</a></div><p className="text-xs text-muted-foreground">Updated {new Date(p.updated_at).toLocaleDateString("en-KE")}</p></div>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-muted-foreground"><span className="rounded-lg bg-paper-2 px-2.5 py-1">{paymentPreferenceLabel(p.payment_preference)}</span><span className="rounded-lg bg-paper-2 px-2.5 py-1">{paymentStageLabel(p.payment_stage)}</span></div>
          {p.progress_note && <p className="mt-3 line-clamp-2 break-words text-sm text-muted-foreground">Latest update: “{p.progress_note}”</p>}
          {replying === p.id ? <ReplyForm project={p} onDone={() => setReplying(null)} /> : <div className="mt-4 flex flex-wrap gap-2"><Button variant="brand-outline" size="pill" onClick={() => setReplying(p.id)}><Send className="h-4 w-4" />Reply &amp; update</Button><Button asChild variant="ghost" size="pill"><a href={`mailto:${p.contact_email}?subject=${encodeURIComponent(`Your project: ${p.title}`)}`}><Mail className="h-4 w-4" />Email client</a></Button></div>}
        </article>
      ))}
    </div>
  </section>;
}
