import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { MessageCircle, ArrowRight, Clock3 } from "lucide-react";
import { projectsQuery, statusLabel } from "@/lib/projects";
import { serviceCatalog } from "@/lib/service-catalog";

export function MucheraConnectInbox() {
  const projects = useQuery(projectsQuery());
  const rows = projects.data ?? [];

  return <section aria-labelledby="connect-title">
    <header className="mb-6">
      <p className="client-kicker">MUCHERA CONNECT</p>
      <h1 id="connect-title" className="mt-2 font-display text-3xl sm:text-4xl">Your conversations</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Choose a project to open its private live conversation with the studio. Messages, shared files and meeting details stay together with the work.</p>
    </header>
    {projects.isLoading ? <div className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground" aria-busy="true">Loading your conversations…</div>
      : projects.isError ? <div role="alert" className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground">Your conversations could not load. Refresh the page and try again.</div>
      : rows.length ? <div className="grid gap-3">
        {rows.map(project => <Link key={project.id} to="/projects/$project" params={{ project: project.id }} className="group flex min-h-24 items-center gap-4 rounded-2xl border border-line bg-card p-4 transition-colors hover:border-[var(--admin-accent)] hover:bg-muted/30 sm:p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><MessageCircle className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{project.title}</span>
            <span className="mt-1 block truncate text-xs text-muted-foreground">{serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "Studio project"}</span>
            <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"><Clock3 className="h-3 w-3" />{statusLabel(project.status)} · Open conversation</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
        </Link>)}
      </div> : <div className="rounded-2xl border border-dashed border-line bg-card p-8 text-center">
        <MessageCircle className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-3 font-semibold">No project conversations yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">When you submit a project, its private Muchera Connect conversation will appear here.</p>
        <Link to="/projects" search={{ tab: "new" }} className="mt-4 inline-flex min-h-10 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background">Start a project</Link>
      </div>}
  </section>;
}
