import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CalendarDays, Check, Circle, Clock3, ListChecks, Plus } from "lucide-react";

type Department = "motion" | "design" | "printing" | "other";
type Milestone = { id: string; title: string; description: string; due_date: string | null; status: "planned" | "in_progress" | "completed"; sort_order: number };
const db = supabase as unknown as { from: (table: string) => any };
const stagePlans: Record<Department, Array<{ title: string; description: string }>> = {
  motion: [
    { title: "Brief received", description: "Confirm the footage, objective, audience and deliverables." },
    { title: "Concept & script", description: "Agree the creative direction, story and edit approach." },
    { title: "First cut", description: "Review the first assembled edit and overall pacing." },
    { title: "Revisions", description: "Apply the agreed feedback and prepare the final cut." },
    { title: "Final master", description: "Approve the final export and release delivery files." },
  ],
  design: [
    { title: "Brief received", description: "Confirm the content, audience, dimensions and supplied assets." },
    { title: "Direction & moodboard", description: "Agree the visual direction, references and design system." },
    { title: "First proof", description: "Review the first design proof for content and layout." },
    { title: "Revisions", description: "Apply the agreed feedback and prepare final artwork." },
    { title: "Final files", description: "Approve the final artwork and release the deliverables." },
  ],
  printing: [
    { title: "Brief received", description: "Confirm quantity, stock, finishing and supplied artwork." },
    { title: "Preflight & setup", description: "Check artwork, dimensions, colour and production requirements." },
    { title: "Proof / sample", description: "Review the production proof or sample before the run." },
    { title: "Production", description: "Print, finish and quality-check the approved order." },
    { title: "Ready for collection", description: "Confirm collection or delivery arrangements." },
  ],
  other: [
    { title: "Brief received", description: "Review the request and confirm the requirements." },
    { title: "Planning", description: "Agree the approach, scope and delivery schedule." },
    { title: "In progress", description: "Work is underway." },
    { title: "Client review", description: "Review the submitted work and share any agreed changes." },
    { title: "Completed", description: "Final work is approved and delivered." },
  ],
};
const labels = { planned: "Up next", in_progress: "In progress", completed: "Completed" };

export function ProjectMilestoneTracker({ projectId, department, studio }: { projectId: string; department: Department; studio: boolean }) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["project-milestones", projectId],
    queryFn: async (): Promise<Milestone[]> => {
      const { data, error } = await db.from("project_milestones").select("id,title,description,due_date,status,sort_order").eq("project_id", projectId).order("sort_order", { ascending: true }).order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Milestone[];
    },
    refetchInterval: 30000,
  });
  const setup = useMutation({
    mutationFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please sign in again.");
      const plan = stagePlans[department];
      const { error } = await db.from("project_milestones").insert(plan.map((stage, index) => ({ project_id: projectId, title: stage.title, description: stage.description, sort_order: index, status: index === 0 ? "in_progress" : "planned", created_by: auth.user.id })));
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project-milestones", projectId] }),
  });
  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Milestone["status"] }) => {
      const { error } = await db.from("project_milestones").update({ status, updated_at: new Date().toISOString() }).eq("id", id).eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project-milestones", projectId] }),
  });
  const rows = query.data ?? [];
  const activeIndex = rows.findIndex(row => row.status === "in_progress");
  const next = rows.find(row => row.status === "planned");
  return <section className="rounded-2xl border border-line bg-card p-4 sm:p-5" aria-label="Project progress tracker">
    <div className="flex items-center gap-2"><ListChecks className="h-4 w-4"/><h3 className="font-semibold">Production tracker</h3><span className="ml-auto text-[10px] text-muted-foreground">{rows.filter(row => row.status === "completed").length}/{rows.length || 5} stages complete</span></div>
    <p className="mt-1 text-xs text-muted-foreground">A shared view of what is complete, what is happening now and what comes next.</p>
    {query.isLoading ? <p className="mt-4 text-xs text-muted-foreground">Loading stage plan…</p> : query.isError ? <p role="alert" className="mt-4 text-xs text-destructive">The production tracker could not be loaded.</p> : rows.length === 0 ? <div className="mt-4 rounded-xl border border-dashed p-4"><p className="text-sm font-medium">The studio has not published a stage plan yet.</p><p className="mt-1 text-xs text-muted-foreground">Once published, you’ll see the creative stages and their expected dates here.</p>{studio && <Button type="button" size="sm" className="mt-3" disabled={setup.isPending} onClick={() => setup.mutate()}><Plus className="mr-1 h-4 w-4"/>{setup.isPending ? "Publishing…" : "Publish stage plan"}</Button>}</div> : <ol className="mt-4 space-y-0">{rows.map((row,index) => <li key={row.id} className="relative flex gap-3 pb-4 last:pb-0"><span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border ${row.status === "completed" ? "border-foreground bg-foreground text-background" : row.status === "in_progress" ? "border-foreground bg-muted text-foreground" : "border-line bg-background text-muted-foreground"}`}>{row.status === "completed" ? <Check className="h-4 w-4"/> : row.status === "in_progress" ? <Clock3 className="h-4 w-4"/> : <Circle className="h-3.5 w-3.5"/>}</span><div className="min-w-0 flex-1 pt-0.5"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold">{row.title}</p><span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">{labels[row.status]}</span></div><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{row.description}</p>{row.due_date && <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground"><CalendarDays className="h-3 w-3"/>Target {new Date(row.due_date + "T12:00:00").toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium"})}</p>}{studio && <div className="mt-2 flex flex-wrap gap-1.5">{row.status !== "completed" && <Button type="button" size="sm" variant="outline" disabled={update.isPending} onClick={() => update.mutate({ id: row.id, status: "completed" })}>Mark complete</Button>}{row.status !== "in_progress" && row.status !== "completed" && <Button type="button" size="sm" variant="ghost" disabled={update.isPending} onClick={() => update.mutate({ id: row.id, status: "in_progress" })}>Set active</Button>}</div>}</div>{index < rows.length - 1 && <span className="absolute left-4 top-8 h-[calc(100%-1.5rem)] w-px bg-border"/>}</li>)}</ol>}
    {next && <p className="mt-4 rounded-lg bg-muted/40 p-3 text-xs"><span className="font-semibold">Next up:</span> {next.title}{activeIndex >= 0 ? ` · Currently: ${rows[activeIndex]?.title}` : ""}</p>}
    {setup.isError || update.isError ? <p role="alert" className="mt-3 text-xs text-destructive">The stage update could not be saved. Refresh and try again.</p> : null}
  </section>;
}
