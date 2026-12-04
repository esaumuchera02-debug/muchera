import { Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, ArrowUpRight, FolderOpen, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { projectsQuery, statusLabel } from "@/lib/projects";
import { serviceCatalog } from "@/lib/service-catalog";

export function ProjectsList({ studio = false }: { studio?: boolean }) {
  const query = useSuspenseQuery(projectsQuery(studio));
  const qc = useQueryClient();
  return <section className="mt-6" aria-label={studio ? "Studio projects" : "My submitted projects"}>
    <div className="flex items-center justify-between gap-3"><div><h2 className="font-display text-xl">{studio ? "Client projects" : "Your projects"}</h2><p className="mt-1 text-xs text-muted-foreground">{query.data.length} {query.data.length === 1 ? "project" : "projects"} in your workspace</p></div><Button variant="outline" size="icon" className="rounded-xl" aria-label="Refresh projects" title="Refresh projects" onClick={() => qc.invalidateQueries({ queryKey: ["projects"] })}><RefreshCw className={query.isFetching ? "motion-safe:animate-spin" : ""} /></Button></div>
    {!query.data.length && <div className="mt-5 rounded-2xl border border-dashed border-line px-5 py-12 text-center"><FolderOpen className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 font-medium">Your next project starts here</p><p className="mt-1 text-sm text-muted-foreground">{studio ? "Client submissions will appear here." : "Submit a brief below and we'll keep all updates here."}</p></div>}
    <div className="mt-5 grid gap-3 md:grid-cols-2">{query.data.map(project => <Link key={project.id} to="/projects/$project" params={{ project: project.id }} className="group rounded-2xl border border-line bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-lg hover:shadow-black/[0.04] sm:p-5"><div className="flex items-center justify-between gap-3"><span className="inline-flex rounded-full bg-paper-2 px-3 py-1 text-xs font-semibold">{statusLabel(project.status)}</span><ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></div><h3 className="mt-4 break-words font-display text-xl">{project.title}</h3><p className="mt-1 text-sm text-muted-foreground">{serviceCatalog.find(s => s.slug === project.service_slug)?.name ?? "Studio project"}{studio ? \` · \${project.contact_name}\` : ""}</p><div className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />Updated {new Date(project.updated_at).toLocaleDateString("en-KE")}</div></Link>)}</div>
    {query.data.length === 100 && <p className="mt-4 text-sm text-muted-foreground">Showing the 100 most recent projects. Contact the studio for an older project.</p>}
  </section>;
}
