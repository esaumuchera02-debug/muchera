import { Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Check, Clock3, Download, FolderOpen, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { projectsQuery, statusLabel, deliveryFiles } from "@/lib/projects";
import { projectStatuses, projectStatusLabels } from "@/lib/project-schemas";
import { serviceCatalog } from "@/lib/service-catalog";
import { useEffect, useState } from "react";

type Filter = "all" | "active" | "needs" | "delivered";
const stageOrder = projectStatuses;
const nextLine: Record<string, string> = {
  submitted: "Your brief is with us. We’ll review what you need.",
  reviewing: "We’re reviewing your brief and confirming the details.",
  in_progress: "We’re working on your project.",
  client_review: "Your turn: have a look and tell us what you think.",
  delivered: "Delivered. Your files are ready to download.",
};
function relativeTime(value: string) {
  const delta = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(delta / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} days ago`;
  return new Date(value).toLocaleDateString("en-KE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Africa/Nairobi" });
}
function fullDate(value: string) {
  return new Date(value).toLocaleString("en-KE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" });
}
function stageClass(status: string) { return `client-stage-${status}`; }

export function ProjectsList({ studio = false }: { studio?: boolean }) {
  const query = useSuspenseQuery(projectsQuery(studio));
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [highlightId, setHighlightId] = useState("");
  useEffect(() => { const id = sessionStorage.getItem("client-new-project-highlight"); if (!id) return; setHighlightId(id); sessionStorage.removeItem("client-new-project-highlight"); const timer = window.setTimeout(() => setHighlightId(""), 3200); return () => window.clearTimeout(timer); }, []);
  const projects = query.data;
  const needsYou = projects.filter(project => project.status === "client_review" || project.payment_stage === "not_agreed" || (project.status === "delivered" && deliveryFiles(project.delivery_files).length > 0));
  const counts = {
    all: projects.length,
    active: projects.filter(project => project.status !== "delivered").length,
    needs: needsYou.length,
    delivered: projects.filter(project => project.status === "delivered").length,
  };
  const rows = projects.filter(project => filter === "all" || (filter === "active" ? project.status !== "delivered" : filter === "delivered" ? project.status === "delivered" : needsYou.some(item => item.id === project.id)));
  const syncAge = Math.max(0, Math.floor((Date.now() - query.dataUpdatedAt) / 60000));
  const syncLabel = query.isFetching ? "Syncing…" : syncAge < 1 ? "Synced just now" : `Synced ${syncAge} min ago`;
  return <section className="client-project-list" aria-label={studio ? "Studio projects" : "My submitted projects"}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{projects.length} {projects.length === 1 ? "project" : "projects"} in your workspace</p><button type="button" onClick={() => void qc.invalidateQueries({ queryKey: ["projects"] })} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label="Sync projects"><span className={`h-2 w-2 rounded-full bg-[var(--admin-accent)] ${query.isFetching ? "animate-pulse" : ""}`} />{syncLabel}<RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`} /></button></div>
    {needsYou.length > 0 && <aside className="client-needs-you mb-5 rounded-2xl border p-4 sm:p-5"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-[var(--admin-accent)]" /><h3 className="text-sm font-semibold">A few things need your attention</h3></div><div className="mt-3 grid gap-2 sm:grid-cols-2">{needsYou.slice(0, 4).map(project => <Link key={project.id} to="/projects/$project" params={{ project: project.id }} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-background/70 px-3 py-2 text-sm transition-colors hover:bg-background"><span className="min-w-0"><span className="block truncate font-medium">{project.title}</span><span className="block text-xs text-muted-foreground">{project.status === "client_review" ? "Your feedback is needed" : project.status === "delivered" ? "Files are ready" : "Payment details to confirm"}</span></span><ArrowUpRight className="h-4 w-4 shrink-0" /></Link>)}</div></aside>}
    <div className="client-filter-row mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter projects">{(["all", "active", "needs", "delivered"] as const).map(key => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`client-filter-chip ${filter === key ? "is-active" : ""}`}>{({all:"All",active:"In progress",needs:"Needs you",delivered:"Delivered"})[key]} <span>{counts[key]}</span></button>)}</div>
    {!projects.length && <div className="client-empty-state rounded-3xl border border-dashed px-5 py-12 text-center sm:p-12"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><FolderOpen className="h-7 w-7" /></span><h3 className="mt-5 font-display text-2xl">Your projects will live here</h3><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">Send us a brief and we’ll keep your updates, messages and finished files together in one place.</p><div className="mx-auto mt-7 grid max-w-2xl gap-4 text-left sm:grid-cols-3">{[["01","Send your brief"],["02","We confirm scope and pricing"],["03","Review and download"]].map(([n,label]) => <div key={n} className="rounded-2xl bg-muted/50 p-4"><span className="text-xs font-semibold text-[var(--admin-accent)]">{n}</span><p className="mt-2 text-sm font-medium">{label}</p></div>)}</div><Link to="/projects" search={{tab:"new"}} className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5 active:scale-[.98]">Start your first project <ArrowUpRight className="h-4 w-4" /></Link></div>}
    {projects.length > 0 && rows.length === 0 && <div className="rounded-2xl border border-dashed p-8 text-center"><p className="font-medium">Nothing in this filter yet</p><p className="mt-1 text-sm text-muted-foreground">Try another view to see your projects.</p></div>}
    <div className="grid gap-3">{rows.map((project, index) => {
      const service = serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "Studio project";
      const step = stageOrder.indexOf(project.status as typeof stageOrder[number]);
      const files = deliveryFiles(project.delivery_files);
      const action = project.status === "client_review" ? "Review & reply" : project.status === "delivered" ? "Download files" : "View progress";
      return <Link key={project.id} to="/projects/$project" params={{project:project.id}} className={`client-project-card group block rounded-2xl border border-line bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--admin-accent)] sm:p-5 ${highlightId === project.id ? "is-new" : ""}`} style={{animationDelay:`${index*40}ms`}}>
        <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="break-words font-display text-xl sm:text-2xl">{project.title}</h3><span className={`client-status-pill ${stageClass(project.status)}`}><i aria-hidden="true" />{statusLabel(project.status)}</span></div><p className="mt-1 text-sm text-muted-foreground">{service}</p></div><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-muted-foreground transition-all group-hover:border-[var(--admin-accent)] group-hover:text-[var(--admin-accent)]"><ArrowUpRight className="h-4 w-4" /></span></div>
        <ol className="client-stage-stepper mt-5" aria-label={`Progress: ${statusLabel(project.status)}`}>{stageOrder.map((stage,i)=><li key={stage} className={`client-stage-step ${i<step?"is-complete":""} ${i===step?"is-current":""}`}><span>{i<step?<Check className="h-3 w-3"/>:i+1}</span><small>{projectStatusLabels[stage]}</small></li>)}</ol>
        <p className="mt-3 text-sm font-medium">{nextLine[project.status] ?? "We’ll share your next update here."}</p>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-t border-line pt-4"><div className="min-w-0 flex-1"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Latest studio update</p>{project.progress_note ? <p className="client-update-quote mt-1 line-clamp-2 text-sm">“{project.progress_note}”</p> : <p className="mt-1 text-sm text-muted-foreground">We’ll post an update here when there’s news.</p>}</div><time className="shrink-0 pt-4 text-xs text-muted-foreground" dateTime={project.updated_at} title={fullDate(project.updated_at)}>{relativeTime(project.updated_at)}</time></div>
        <div className="mt-4 flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-xs text-muted-foreground">{project.payment_stage === "not_agreed" ? <span className="client-payment-chip is-warning">! Payment to confirm</span> : <span className="client-payment-chip is-agreed">✓ Payment agreed</span>}{project.status === "delivered" && files.length > 0 ? <span className="text-xs text-[var(--admin-accent)]">{files.length} {files.length === 1 ? "file" : "files"} ready</span> : null}</span><span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--admin-accent-soft)] px-4 text-xs font-semibold text-[var(--admin-accent)]">{action}{project.status === "delivered" ? <Download className="h-3.5 w-3.5"/> : <ArrowUpRight className="h-3.5 w-3.5"/>}</span></div>
      </Link>;
    })}</div>
    {projects.length === 100 && <p className="mt-4 text-sm text-muted-foreground">Showing the 100 most recent projects. Contact the studio for an older project.</p>}
  </section>;
}
