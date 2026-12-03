import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Mail, Send } from "lucide-react";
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
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["projects"] }); setNote(""); onDone(); },
    onError: (e) => setError(e instanceof Error ? e.message : "The reply could not be sent."),
  });
  return (
    <form className="mt-4 space-y-3 border-t border-line pt-4" onSubmit={(e) => {
      e.preventDefault(); setError("");
      if (note.trim().length < 2) { setError("Write a reply for the client."); return; }
      const parsed = projectUpdateInput.safeParse({ id: project.id, status, progress_note: note, delivery_files: files, payment_stage: paymentStage });
      if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the reply."); return; }
      mutation.mutate({ data: parsed.data });
    }}>
      <label className="block text-sm font-medium">Status
        <select value={status} onChange={(e) => isStatus(e.target.value) && setStatus(e.target.value)} className="mt-1 block w-full rounded-lg border border-line bg-background px-3 py-2 text-sm sm:w-64">
          {projectStatuses.map((s) => <option key={s} value={s}>{projectStatusLabels[s]}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium">Payment stage
        <select value={paymentStage} onChange={(e) => { const parsed = paymentStageSchema.safeParse(e.target.value); if (parsed.success) setPaymentStage(parsed.data); }} className="mt-1 block w-full rounded-lg border border-line bg-background px-3 py-2 text-sm sm:w-64">
          {paymentStages.map((stage) => <option key={stage} value={stage}>{paymentStageLabels[stage]}</option>)}
        </select>
      </label>
      <p className="text-xs text-muted-foreground">Records progress only; no payment is processed or verified by this dashboard.</p>
      <label className="block text-sm font-medium">Reply to {project.contact_name}
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={3000} rows={4} placeholder="e.g. Thanks for your brief! First concepts will be ready on Friday." className="mt-1" />
      </label>
      <p className="text-xs text-muted-foreground">The client sees this reply in their project timeline.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="brand" size="pill" disabled={mutation.isPending}><Send />{mutation.isPending ? "Sending…" : "Send reply"}</Button>
        <Button type="button" variant="ghost" size="pill" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

export function StudioDashboard() {
  const query = useQuery(studioProjectsQuery);
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [replying, setReplying] = useState<string | null>(null);
  const projects = query.data ?? [];
  const rows = projects.filter((p) => filter === "all" || p.status === filter);
  const count = (s: Status) => projects.filter((p) => p.status === s).length;
  return (
    <section aria-labelledby="studio-projects" className="mt-10">
      <h2 id="studio-projects" className="font-display text-3xl">Client projects</h2>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {projectStatuses.map((s) => (
          <div key={s} className="rounded-xl border border-line bg-card p-4">
            <div className="font-display text-3xl">{count(s)}</div>
            <div className="mt-1 text-sm text-muted-foreground">{projectStatusLabels[s]}</div>
          </div>
        ))}
      </div>
      <nav aria-label="Filter projects" className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {(["all", ...projectStatuses] as const).map((s) => (
          <Button key={s} size="pill" variant={filter === s ? "brand" : "brand-outline"} onClick={() => setFilter(s)} className="shrink-0">
            {s === "all" ? `All (${projects.length})` : `${projectStatusLabels[s]} (${count(s)})`}
          </Button>
        ))}
      </nav>
      {query.isLoading && <p className="mt-6 text-muted-foreground">Loading client projects…</p>}
      {query.error && <p role="alert" className="mt-6 text-destructive">Projects could not be loaded. Refresh to try again.</p>}
      {query.data && rows.length === 0 && <p className="mt-6 text-muted-foreground">No projects here yet.</p>}
      <div className="mt-6 space-y-4">
        {rows.map((p) => (
          <article key={p.id} className="rounded-2xl border border-line bg-card p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-paper-2 px-3 py-1 text-xs font-semibold">{label(p.status)}</span>
                <h3 className="mt-2 break-words font-display text-xl">{p.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{serviceCatalog.find((s) => s.slug === p.service_slug)?.name ?? "Studio project"} · Updated {new Date(p.updated_at).toLocaleDateString("en-KE")}</p>
                <p className="mt-2 break-words text-sm"><strong>{p.contact_name}</strong> · <a className="underline" href={`mailto:${p.contact_email}`}>{p.contact_email}</a></p>
                <p className="mt-2 text-xs text-muted-foreground">{paymentPreferenceLabel(p.payment_preference)} · {paymentStageLabel(p.payment_stage)}</p>
                {p.progress_note && <p className="mt-2 break-words text-sm text-muted-foreground">Last reply: “{p.progress_note}”</p>}
              </div>
              <Button asChild variant="ghost" size="icon" aria-label={`Open ${p.title}`}><Link to="/projects/$project" params={{ project: p.id }}><ArrowUpRight /></Link></Button>
            </div>
            {replying === p.id ? <ReplyForm project={p} onDone={() => setReplying(null)} /> : (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="brand-outline" size="pill" onClick={() => setReplying(p.id)}><Send />Reply &amp; update status</Button>
                <Button asChild variant="ghost" size="pill"><a href={`mailto:${p.contact_email}?subject=${encodeURIComponent(`Your project: ${p.title}`)}`}><Mail />Email client</a></Button>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
