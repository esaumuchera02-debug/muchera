import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, MessageCircle, Plus, Search } from "lucide-react";
import { ProjectWorkroom } from "@/components/site/ProjectWorkroom";
import { projectsQuery, statusLabel } from "@/lib/projects";
import { serviceCatalog } from "@/lib/service-catalog";

export function MucheraConnectInbox() {
  const projects = useQuery(projectsQuery());
  const rows = projects.data ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const selected = rows.find(project => project.id === selectedId) ?? null;
  const filtered = rows.filter(project => {
    const term = search.trim().toLocaleLowerCase();
    return !term || project.title.toLocaleLowerCase().includes(term) ||
      (serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "").toLocaleLowerCase().includes(term);
  });

  useEffect(() => {
    if (!selectedId && rows.length && window.matchMedia("(min-width: 1024px)").matches) {
      setSelectedId(rows[0].id);
    }
    if (selectedId && !rows.some(project => project.id === selectedId)) setSelectedId(null);
  }, [rows, selectedId]);

  return <section aria-labelledby="connect-title" className="min-w-0">
    <header className="mb-5">
      <p className="client-kicker">MUCHERA CONNECT</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div><h1 id="connect-title" className="font-display text-3xl sm:text-4xl">Messages</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your private conversations with Muchera Origin.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-emerald-500" />Live project chat</span>
      </div>
    </header>

    {projects.isLoading ? <div className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground" aria-busy="true">Loading your conversations…</div>
      : projects.isError ? <div role="alert" className="rounded-2xl border border-line bg-card p-6 text-sm text-muted-foreground">Your conversations could not load. Refresh the page and try again.</div>
      : rows.length ? <div className="grid min-h-[min(72vh,760px)] overflow-hidden rounded-2xl border border-line bg-card shadow-sm lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside className={`min-h-0 border-line lg:border-r ${selected ? "hidden lg:flex lg:flex-col" : "flex flex-col"}`} aria-label="Conversations">
          <div className="border-b border-line p-4">
            <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">All conversations</h2><span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{rows.length}</span></div>
            <label className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-line bg-background px-3"><Search className="h-4 w-4 text-muted-foreground" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search projects…" aria-label="Search conversations" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" /></label>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {filtered.length ? filtered.map(project => {
              const active = selectedId === project.id;
              const service = serviceCatalog.find(item => item.slug === project.service_slug)?.name ?? "Studio project";
              return <button key={project.id} type="button" onClick={() => setSelectedId(project.id)} aria-current={active ? "true" : undefined} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors ${active ? "bg-[var(--admin-accent-soft)]" : "hover:bg-muted/70"}`}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted text-foreground"><MessageCircle className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{project.title}</span><span className="mt-0.5 block truncate text-xs text-muted-foreground">{service}</span><span className="mt-1 block truncate text-[11px] text-muted-foreground">{statusLabel(project.status)}</span></span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>;
            }) : <p className="p-4 text-center text-sm text-muted-foreground">No conversations match that search.</p>}
          </div>
          <div className="border-t border-line p-3"><Link to="/projects" search={{ tab: "new" }} className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-line text-sm font-medium hover:bg-muted"><Plus className="h-4 w-4" />Start a project</Link></div>
        </aside>

        <div className={`min-w-0 min-h-0 flex-col ${selected ? "flex" : "hidden lg:flex"}`}>
          {selected ? <>
            <header className="flex min-h-[4.5rem] items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
              <button type="button" onClick={() => setSelectedId(null)} aria-label="Back to conversations" className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-muted lg:hidden"><ArrowLeft className="h-4 w-4" /></button>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><MessageCircle className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{selected.title}</span><span className="block truncate text-xs text-muted-foreground">{serviceCatalog.find(item => item.slug === selected.service_slug)?.name ?? "Studio project"} · {statusLabel(selected.status)}</span></span>
              <span className="hidden text-xs text-muted-foreground sm:block">Private project chat</span>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 sm:px-5">
              <ProjectWorkroom key={selected.id} projectId={selected.id} studio={false} inbox />
            </div>
          </> : <div className="hidden flex-1 flex-col items-center justify-center p-8 text-center lg:flex"><span className="grid h-16 w-16 place-items-center rounded-full bg-muted"><MessageCircle className="h-7 w-7 text-muted-foreground" /></span><h2 className="mt-4 font-display text-xl">Your conversations</h2><p className="mt-2 max-w-xs text-sm text-muted-foreground">Choose a project on the left to open its live conversation with the studio.</p></div>}
        </div>
      </div> : <div className="rounded-2xl border border-dashed border-line bg-card p-8 text-center">
        <MessageCircle className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-3 font-semibold">No conversations yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">When you submit a project, its private Muchera Connect conversation will appear here.</p>
        <Link to="/projects" search={{ tab: "new" }} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background"><Plus className="h-4 w-4" />Start a project</Link>
      </div>}
  </section>;
}
