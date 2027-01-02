import { PRIVATE_LINK_TTL_SECONDS } from "@/lib/private-links";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Mail, Send, FolderKanban, Clock3, CheckCircle2, CircleDashed, LayoutGrid, List, MessageCircle, ChevronRight, ExternalLink, FileText, Download, MessageSquareText, Wallet, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { serviceCatalog } from "@/lib/service-catalog";
import { projectStatuses, projectStatusLabels, projectUpdateInput, deliveryFileSchema } from "@/lib/project-schemas";
import { updateProject } from "@/lib/projects.functions";
import { ProjectQuotes } from "@/components/site/ProjectQuotes";
import { ProjectPayments } from "@/components/site/ProjectPayments";
import { ProjectWorkroom } from "@/components/site/ProjectWorkroom";
import { ProjectArtworkReview } from "@/components/site/ProjectArtworkReview";
import { ProjectMilestones } from "@/components/site/ProjectMilestones";
import { ProjectActivityTimeline } from "@/components/site/ProjectActivityTimeline";
import { deliveryFiles } from "@/lib/projects";
import { paymentPreferenceLabel, paymentStageLabel, paymentStageLabels, paymentStages, paymentStageSchema, type PaymentStage } from "@/lib/creative-payments";

type Status = typeof projectStatuses[number];
const stageOrder: Status[] = ["submitted", "reviewing", "quoted", "in_progress", "client_review", "approved", "delivered"];
const studioProjectsQuery = queryOptions({
  queryKey: ["projects", "studio-dashboard"],
  queryFn: async () => {
    const { data, error } = await supabase.from("client_projects").select("id,title,description,service_slug,status,progress_note,delivery_files,payment_preference,payment_stage,contact_name,contact_email,contact_phone,created_at,updated_at").order("updated_at", { ascending: false }).limit(200);
    if (error) throw error;
    return data;
  },
  refetchInterval: 30000,
});
type Project = { id: string; title: string; description: string; service_slug: string; status: string; progress_note: string; delivery_files: unknown; payment_preference: string; payment_stage: string; contact_name: string; contact_email: string; contact_phone: string | null; created_at: string; updated_at: string };
const isStatus = (s: string): s is Status => (projectStatuses as readonly string[]).includes(s);
const label = (s: string) => (isStatus(s) ? projectStatusLabels[s] : s);
function whatsappPhone(phone: string | null | undefined) {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") || digits.startsWith("1")) return `254${digits}`;
  return digits;
}

function relativeTime(value: string) {
  const delta = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(delta / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" });
}
function CountUp({ value }: { value: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCount(value); return; }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 500);
      setCount(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);
  return <>{count}</>;
}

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
      if (status === "delivered") toast.success("Project marked as delivered.");
      setNote(""); onDone();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "The reply could not be sent."),
  });
  return <form className="admin-reply-form mt-5 space-y-4 border-t pt-5" onSubmit={(e) => {
    e.preventDefault(); setError("");
    if (note.trim().length < 2) { setError("Write a reply for the client."); return; }
    const parsed = projectUpdateInput.safeParse({ id: project.id, status, progress_note: note, delivery_files: files, payment_stage: paymentStage });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the reply."); return; }
    mutation.mutate({ data: parsed.data });
  }}>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><span className="block text-sm font-medium">Project status</span><DropdownMenu><DropdownMenuTrigger asChild><button type="button" className="admin-form-menu-trigger">{projectStatusLabels[status]} <ChevronRight className="h-4 w-4 rotate-90" /></button></DropdownMenuTrigger><DropdownMenuContent align="start">{projectStatuses.map(stage => <DropdownMenuItem key={stage} onSelect={() => setStatus(stage)}>{projectStatusLabels[stage]}{status === stage && <CheckCircle2 className="ml-auto h-4 w-4" />}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu></div>
      <div className="space-y-2"><span className="block text-sm font-medium">Payment stage</span><DropdownMenu><DropdownMenuTrigger asChild><button type="button" className="admin-form-menu-trigger">{paymentStageLabels[paymentStage]} <ChevronRight className="h-4 w-4 rotate-90" /></button></DropdownMenuTrigger><DropdownMenuContent align="start">{paymentStages.map(stage => <DropdownMenuItem key={stage} onSelect={() => setPaymentStage(stage)}>{paymentStageLabels[stage]}{paymentStage === stage && <CheckCircle2 className="ml-auto h-4 w-4" />}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu></div>
    </div>
    <p className="text-xs text-muted-foreground">Payment stage records progress only; no payment is processed or verified here.</p>
    <label className="block text-sm font-medium">Message to {project.contact_name}<Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={3000} rows={4} placeholder="Share a progress update or ask for anything you need." className="mt-2" /></label>
    <p className="text-xs text-muted-foreground">This message will appear in the client's project timeline.</p>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button type="submit" variant="brand" size="pill" disabled={mutation.isPending}><Send className="h-4 w-4" />{mutation.isPending ? "Sending…" : "Send update"}</Button><Button type="button" variant="ghost" size="pill" onClick={onDone}>Cancel</Button></div>
  </form>;
}

function AdminDeliveryFiles({ project }: { project: Project }) {
  const files = deliveryFiles(project.delivery_files);
  const [busyPath, setBusyPath] = useState<string | null>(null);
  const [error, setError] = useState("");
  return <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
    <div className="flex items-center justify-between gap-3"><div><h3 className="font-display text-lg font-semibold">Final delivery files</h3><p className="mt-1 text-xs text-muted-foreground">Released project files stored against this project.</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs tabular-nums">{files.length}</span></div>
    {files.length ? <div className="mt-4 space-y-2">{files.map(file=><div key={file.path} className="flex min-w-0 items-center gap-3 rounded-xl border border-line p-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-muted"><FileText className="h-4 w-4"/></span><span className="min-w-0 flex-1 truncate text-sm font-medium">{file.name}</span><Button type="button" size="sm" variant="outline" disabled={busyPath===file.path} onClick={async()=>{setBusyPath(file.path);setError("");try{const {data,error}=await supabase.storage.from("project-deliveries").createSignedUrl(file.path,PRIVATE_LINK_TTL_SECONDS);if(error||!data?.signedUrl)throw error??new Error("Secure download link unavailable");window.open(data.signedUrl,"_blank","noopener,noreferrer");}catch{setError("A secure download link could not be created. Try again.");}finally{setBusyPath(null);}}}><Download className="mr-2 h-4 w-4"/>{busyPath===file.path?"Preparing…":"Download"}</Button></div>)}</div> : <div className="mt-4 rounded-xl border border-dashed p-6 text-center"><FileText className="mx-auto h-5 w-5 text-muted-foreground"/><p className="mt-2 text-sm font-medium">No final files yet</p><p className="mt-1 text-xs text-muted-foreground">Final deliverables will appear here after the studio releases them.</p></div>}
    {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}
  </section>;
}

export function StudioDashboard({ initialFilter = "all", focusedProjectId, onProjectFocusHandled, highlightedProjectIds = [] }: { initialFilter?: "all" | "active" | Status; focusedProjectId?: string | null; onProjectFocusHandled?: () => void; highlightedProjectIds?: string[] }) {
  const query = useQuery(studioProjectsQuery);
  const [filter, setFilter] = useState<"all" | "active" | Status>(initialFilter);
  const [replying, setReplying] = useState(false);
  const [selected, setSelected] = useState<Project | null>(null);
  const [view, setView] = useState<"cards" | "list">("cards");
  const [detailTab, setDetailTab] = useState<"overview" | "workroom" | "payment" | "review" | "files" | "brief">("overview");
  const [search, setSearch] = useState("");
  const projects = query.data ?? [];
  const rows = projects.filter((p) => (filter === "all" || (filter === "active" ? p.status !== "delivered" : p.status === filter)) && (!search.trim() || (p.title + " " + p.contact_name + " " + p.contact_email + " " + p.service_slug).toLowerCase().includes(search.trim().toLowerCase())));
  const count = (s: Status) => projects.filter((p) => p.status === s).length;
  const active = projects.filter(p => !["delivered", "completed", "cancelled"].includes(p.status)).length;
  const stats = [
    { label: "Total projects", value: projects.length, icon: FolderKanban },
    { label: "Active work", value: active, icon: Clock3 },
    { label: "Delivered", value: count("delivered"), icon: CheckCircle2 },
  ];
  const serviceName = (slug: string) => serviceCatalog.find((s) => s.slug === slug)?.name ?? "Studio project";
  const openProject = (project: Project, reply = false) => { setSelected(project); setReplying(reply); setDetailTab("overview"); };
  useEffect(() => {
    if (!focusedProjectId || !query.data) return;
    const project = query.data.find(item => item.id === focusedProjectId);
    if (project) { setSelected(project); setReplying(false); onProjectFocusHandled?.(); }
  }, [focusedProjectId, query.data, onProjectFocusHandled]);

  return <section aria-labelledby="studio-projects" className="admin-projects">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">WORK IN PROGRESS</p><h2 id="studio-projects" className="mt-2 font-display text-2xl sm:text-3xl">Client projects</h2><p className="mt-1 text-sm text-muted-foreground">Keep every brief moving and every client in the loop.</p></div><span className="text-sm text-muted-foreground">{projects.length} total records</span></div>
    <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">{stats.map(({ label: title, value, icon: Icon }) => <div key={title} className="admin-stat-card rounded-2xl border bg-card p-3 sm:p-5"><div className="flex items-center gap-2 text-muted-foreground"><Icon className="h-4 w-4" /><span className="text-[11px] font-medium sm:text-xs">{title}</span></div><p className="mt-3 font-display text-2xl tabular-nums sm:text-3xl">{query.isLoading ? "—" : <CountUp value={value} />}</p></div>)}</div>
    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="w-full sm:max-w-sm"><Input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search projects or clients..." aria-label="Search projects or clients" className="h-10" /></div>
      <div className="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter projects">
        {(["all", "active", ...projectStatuses] as const).map((s) => <Button key={s} size="pill" variant={filter === s ? "brand" : "outline"} onClick={() => setFilter(s)} className="shrink-0">{s === "all" ? <>All · <CountUp value={projects.length} /></> : s === "active" ? <>Active · <CountUp value={active} /></> : <>{projectStatusLabels[s]} · <CountUp value={count(s)} /></>}</Button>)}
      </div>
      <div className="admin-view-toggle flex shrink-0 rounded-xl border p-1" role="group" aria-label="Project view">
        <button type="button" onClick={() => setView("cards")} aria-pressed={view === "cards"} aria-label="Card view" className={view === "cards" ? "is-active" : ""}><LayoutGrid className="h-4 w-4" /></button>
        <button type="button" onClick={() => setView("list")} aria-pressed={view === "list"} aria-label="Compact list view" className={view === "list" ? "is-active" : ""}><List className="h-4 w-4" /></button>
      </div>
    </div>
    {query.isLoading && <div className="admin-loading mt-4 grid gap-3 sm:grid-cols-2"><div className="h-52 animate-pulse rounded-2xl border bg-card" /><div className="h-52 animate-pulse rounded-2xl border bg-card" /></div>}
    {query.error && <p role="alert" className="mt-4 rounded-2xl border border-destructive/30 p-5 text-sm text-destructive">Projects could not be loaded. Refresh to try again.</p>}
    {query.data && rows.length === 0 && <div className="admin-empty mt-4 rounded-2xl border border-dashed px-5 py-12 text-center"><CircleDashed className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 font-medium">{projects.length === 0 ? "No projects yet" : "All caught up in this stage"}</p><p className="mt-1 text-sm text-muted-foreground">{projects.length === 0 ? "New client briefs will appear here when submitted." : "Try another stage filter to see more projects."}</p></div>}
    <div className={view === "cards" ? "mt-4 grid gap-3 xl:grid-cols-2" : "admin-project-list mt-4 grid gap-2"}>
      <AnimatePresence initial={false} mode="popLayout">
      {rows.map((p, index) => {
        const status = isStatus(p.status) ? p.status : "submitted";
        const stageIndex = stageOrder.indexOf(status);
        const waiting = ["submitted", "reviewing"].includes(status);
        const service = serviceName(p.service_slug);
        const message = encodeURIComponent(`Hi ${p.contact_name}, I'm following up on your project “${p.title}”.`);
        return <motion.article key={p.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4, scale: 0.985 }} transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }} role="group" aria-label={`Project: ${p.title}`} onClick={() => openProject(p)} style={{ animationDelay: `${index * 40}ms` }} className={`admin-project-card client-project-card admin-enter group rounded-2xl border bg-card p-4 text-left sm:p-5 ${view === "list" ? "is-compact" : ""} ${highlightedProjectIds.includes(p.id) ? "is-new" : ""}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="break-words font-display text-lg font-bold leading-tight sm:text-xl">{p.title}</h3>
                <span className={`client-status-pill client-stage-${status} admin-status-pill status-${status}`}><i aria-hidden="true" />{label(status)}</span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
                <span className="font-medium text-foreground">{p.contact_name || "Client"}</span>
                <span aria-hidden="true">·</span><span>{service}</span>
              </p>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">{p.contact_email}</p>
            </div>
            <button type="button" onClick={event => { event.stopPropagation(); openProject(p); }} aria-label={`Open ${p.title} details`} className="admin-open-affordance grid h-10 w-10 shrink-0 place-items-center rounded-full border">
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold">{label(status)} <span className="font-normal text-muted-foreground">· {Math.max(0, stageIndex + 1)} of {stageOrder.length}</span></span>
              {status === "delivered" ? <span className="inline-flex items-center gap-1 font-semibold text-[var(--admin-accent)]"><CheckCircle2 className="h-3.5 w-3.5" />Complete</span> : <span className="text-muted-foreground">{Math.round((Math.max(0, stageIndex + 1) / stageOrder.length) * 100)}%</span>}
            </div>
            <div className="flex h-1.5 gap-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`Project progress: ${label(status)}`} aria-valuemin={0} aria-valuemax={stageOrder.length} aria-valuenow={Math.max(0, stageIndex + 1)}>
              {stageOrder.map((stage, i) => <span key={stage} className={`min-w-0 flex-1 rounded-full ${i <= stageIndex ? "bg-[var(--admin-accent)]" : "bg-muted-foreground/20"}`} />)}
            </div>
            <div className="mt-2 flex items-center justify-between gap-1 text-[9px] text-muted-foreground sm:text-[10px]">
              <span>Brief</span><span>Review</span><span>Quoted</span><span>In progress</span><span>Client review</span><span>Approved</span><span>Done</span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-muted/45 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Latest studio update</p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed sm:text-sm">{p.progress_note ? p.progress_note : <span className="text-muted-foreground">No update sent yet.</span>}</p>
            </div>
            <time className="shrink-0 text-[10px] text-muted-foreground sm:text-xs" dateTime={p.updated_at}>{relativeTime(p.updated_at)}</time>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={`admin-payment-chip ${p.payment_stage === "not_agreed" ? "is-warning" : "is-agreed"}`}>{p.payment_stage === "not_agreed" ? "!" : "✓"} {paymentStageLabel(p.payment_stage)}</span>
            {waiting && <span className="admin-waiting-chip"><Clock3 className="h-3.5 w-3.5" />Waiting on you</span>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
            <Button variant="brand-outline" size="pill" onClick={() => openProject(p, true)}><Send className="h-4 w-4" />Reply &amp; update</Button>
            <Button asChild variant="ghost" size="icon" aria-label={`Email ${p.contact_name}`}><a href={`mailto:${p.contact_email}?subject=${encodeURIComponent(`Your project: ${p.title}`)}`}><Mail className="h-4 w-4" /></a></Button>
            <Button asChild variant="ghost" size="icon" aria-label={`WhatsApp about ${p.title}`}><a href={`https://wa.me/${whatsappPhone(p.contact_phone)}?text=${message}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /></a></Button>
            <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">Open project <ChevronRight className="h-3.5 w-3.5" /></span>
          </div>
        </motion.article>;
      })}
      </AnimatePresence>
    </div>
    <Dialog open={!!selected} onOpenChange={open => { if (!open) { setSelected(null); setReplying(false); } }}>
      <DialogContent className="admin-project-drawer max-h-[92vh] max-w-5xl overflow-y-auto rounded-2xl p-4 sm:p-6 lg:p-8">
        {selected && <>
          <div className="pr-8"><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">PROJECT WORKSPACE</p><div className="mt-2 flex flex-wrap items-center gap-2"><DialogTitle className="min-w-0 flex-1 font-display text-2xl">{selected.title}</DialogTitle><span className={`admin-status-pill status-${selected.status}`}><i aria-hidden="true"/>{label(selected.status)}</span></div><DialogDescription className="mt-1">{selected.contact_name} · {serviceName(selected.service_slug)} · Ref. {selected.id.slice(0,8)}</DialogDescription></div>
          <nav aria-label="Admin project sections" className="mt-4 flex shrink-0 gap-1 overflow-x-auto border-y border-line py-2">
            {([{id:"overview",label:"Overview",icon:FolderKanban},{id:"workroom",label:"Workroom",icon:MessageSquareText},{id:"payment",label:"Payment",icon:Wallet},{id:"review",label:"Review",icon:CheckCircle2},{id:"files",label:"Files",icon:FileText},{id:"brief",label:"Brief",icon:ClipboardList}] as const).map(item=><button key={item.id} type="button" aria-pressed={detailTab===item.id} onClick={()=>setDetailTab(item.id)} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold transition-colors ${detailTab===item.id?"bg-foreground text-background":"text-muted-foreground hover:bg-muted hover:text-foreground"}`}><item.icon className="h-3.5 w-3.5"/>{item.label}{item.id==="files" && <span className="rounded-full bg-muted/70 px-1.5 py-0.5 text-[10px] tabular-nums">{deliveryFiles(selected.delivery_files).length}</span>}</button>)}
          </nav>
          <div className="min-w-0">
            {detailTab==="overview" && <div className="space-y-4">
              <section className="rounded-2xl border border-line bg-card p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold text-muted-foreground">NEXT STUDIO ACTION</p><h3 className="mt-1 font-display text-xl font-semibold">{selected.status==="submitted"?"Review the new brief":selected.status==="reviewing"?"Send the client an update":selected.status==="quoted"?"Follow up on the quote":selected.status==="in_progress"?"Move the work forward":selected.status==="client_review"?"Check client feedback":selected.status==="approved"?"Prepare final delivery":"Project completed"}</h3><p className="mt-1 text-sm text-muted-foreground">{selected.progress_note || "No client-visible progress update has been sent yet."}</p></div><Button type="button" variant="brand" size="pill" onClick={()=>setReplying(value=>!value)}><Send className="h-4 w-4"/>{replying?"Close update":"Reply & update"}</Button></div>
                {replying && <ReplyForm project={selected} onDone={()=>{setReplying(false);setSelected(null);}}/>}
              </section>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-xl border border-line bg-card p-4"><p className="text-xs text-muted-foreground">Payment preference</p><p className="mt-1 text-sm font-semibold">{paymentPreferenceLabel(selected.payment_preference)}</p></div><div className="rounded-xl border border-line bg-card p-4"><p className="text-xs text-muted-foreground">Payment stage</p><p className="mt-1 text-sm font-semibold">{paymentStageLabel(selected.payment_stage)}</p></div><div className="col-span-2 rounded-xl border border-line bg-card p-4 sm:col-span-1"><p className="text-xs text-muted-foreground">Final files</p><p className="mt-1 text-sm font-semibold">{deliveryFiles(selected.delivery_files).length} available</p></div></div>
              <div className="grid gap-3 rounded-xl bg-muted/50 p-4 text-sm sm:grid-cols-2"><div><p className="text-xs text-muted-foreground">Client email</p><a className="mt-1 inline-flex items-center gap-1 break-all underline" href={`mailto:${selected.contact_email}`}>{selected.contact_email} <ExternalLink className="h-3 w-3" /></a></div><div><p className="text-xs text-muted-foreground">M-PESA phone</p>{selected.contact_phone ? <a className="mt-1 inline-flex items-center gap-1 underline" href={`tel:${selected.contact_phone}`}>{selected.contact_phone}</a> : <p className="mt-1 font-medium text-muted-foreground">Not provided</p>}</div><div><p className="text-xs text-muted-foreground">Created</p><p className="mt-1 font-medium">{new Date(selected.created_at).toLocaleDateString("en-KE",{day:"numeric",month:"short",year:"numeric",timeZone:"Africa/Nairobi"})}</p></div><div><p className="text-xs text-muted-foreground">Last updated</p><p className="mt-1 font-medium">{relativeTime(selected.updated_at)}</p></div></div>
              <ProjectActivityTimeline projectId={selected.id}/>
              <div className="flex flex-wrap gap-2"><Button asChild variant="outline" size="pill"><a href={`mailto:${selected.contact_email}?subject=${encodeURIComponent(`Your project: ${selected.title}`)}`}><Mail className="h-4 w-4"/>Email client</a></Button><Button asChild variant="outline" size="pill"><a href={`https://wa.me/${whatsappPhone(selected.contact_phone)}?text=${encodeURIComponent(`Hi ${selected.contact_name}, I'm following up on your project “${selected.title}”.`)}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4"/>WhatsApp</a></Button></div>
            </div>}
            {detailTab==="workroom" && <ProjectWorkroom key={selected.id} projectId={selected.id} studio/>}
            {detailTab==="payment" && <div className="space-y-4"><ProjectQuotes projectId={selected.id} studio/><ProjectPayments projectId={selected.id} studio/></div>}
            {detailTab==="review" && <ProjectArtworkReview projectId={selected.id} studio reviewType={serviceCatalog.find(item=>item.slug===selected.service_slug)?.department==="motion"?"motion":serviceCatalog.find(item=>item.slug===selected.service_slug)?.department==="printing"?"print":"design"}/>}
            {detailTab==="files" && <div className="space-y-4"><AdminDeliveryFiles project={selected}/><p className="text-xs text-muted-foreground">Shared workroom attachments and meeting files are available in the Workroom tab.</p></div>}
            {detailTab==="brief" && <div className="space-y-4"><section className="rounded-2xl border border-line bg-card p-4 sm:p-5"><h3 className="font-display text-lg font-semibold">Original project brief</h3><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">{selected.description}</p></section><ProjectMilestones projectId={selected.id} studio department={serviceCatalog.find(item=>item.slug===selected.service_slug)?.department==="motion"?"motion":serviceCatalog.find(item=>item.slug===selected.service_slug)?.department==="design"?"design":serviceCatalog.find(item=>item.slug===selected.service_slug)?.department==="printing"?"printing":"other"}/></div>}
          </div>
        </>}
      </DialogContent>
    </Dialog>
  </section>;
}
