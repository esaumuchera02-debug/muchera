import { Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { projectsQuery, statusLabel } from "@/lib/projects";
import { serviceCatalog } from "@/lib/service-catalog";

export function ProjectsList({ studio = false }: { studio?: boolean }) {
  const query = useSuspenseQuery(projectsQuery(studio));
  const qc = useQueryClient();
  return <section className="mt-10" aria-label={studio ? "Studio projects" : "My submitted projects"}>
    <div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl">{studio ? "Client projects" : "Your projects"}</h2><Button variant="outline" size="icon" aria-label="Refresh projects" title="Refresh projects" onClick={() => qc.invalidateQueries({ queryKey: ["projects"] })}><RefreshCw className={query.isFetching ? "motion-safe:animate-spin" : ""} /></Button></div>
    {!query.data.length && <p className="py-8 text-muted-foreground">{studio ? "No client projects submitted yet." : "No projects submitted yet."}</p>}
    <div className="mt-5 grid gap-4 md:grid-cols-2">{query.data.map(project => <Link key={project.id} to="/projects/$project" params={{ project: project.id }} className="group rounded-lg border border-line bg-card p-5 transition-colors hover:border-service-accent"><div className="flex justify-between gap-3"><span className="text-xs font-semibold text-service-accent">{statusLabel(project.status)}</span><ArrowUpRight className="h-4 w-4 shrink-0" /></div><h3 className="mt-3 break-words font-display text-xl">{project.title}</h3><p className="mt-2 text-sm text-muted-foreground">{serviceCatalog.find(s => s.slug === project.service_slug)?.name ?? "Studio project"}{studio ? ` · ${project.contact_name}` : ""}</p><p className="mt-4 text-xs text-muted-foreground">Updated {new Date(project.updated_at).toLocaleDateString("en-KE")}</p></Link>)}</div>
    {query.data.length === 100 && <p className="mt-4 text-sm text-muted-foreground">Showing the 100 most recent projects. Contact the studio for an older project.</p>}
  </section>;
}