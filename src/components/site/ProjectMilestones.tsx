import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CalendarDays, CheckCircle2, Circle, Clock3, Flag, Plus } from "lucide-react";

type MilestoneStatus = "planned" | "in_progress" | "completed";
type Department = "motion" | "design" | "printing" | "other";
const stagePlans: Record<Department, Array<{ title: string; description: string }>> = {
  motion: [
    { title: "Brief received", description: "Confirm footage, objective, audience and deliverables." },
    { title: "Concept & script", description: "Agree the creative direction, story and edit approach." },
    { title: "First cut", description: "Review the first assembled edit and overall pacing." },
    { title: "Revisions", description: "Apply the agreed feedback and prepare the final cut." },
    { title: "Final master", description: "Approve the final export and release delivery files." },
  ],
  design: [
    { title: "Brief received", description: "Confirm content, audience, dimensions and supplied assets." },
    { title: "Direction & moodboard", description: "Agree visual direction, references and design system." },
    { title: "First proof", description: "Review the first design proof for content and layout." },
    { title: "Revisions", description: "Apply the agreed feedback and prepare final artwork." },
    { title: "Final files", description: "Approve the final artwork and release deliverables." },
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
    { title: "Client review", description: "Review submitted work and share agreed changes." },
    { title: "Completed", description: "Final work is approved and delivered." },
  ],
};

type Milestone = { id: string; title: string; description: string; due_date: string | null; status: MilestoneStatus; sort_order: number; created_at: string };
const db = supabase as any;
const statusLabel: Record<MilestoneStatus, string> = { planned: "Planned", in_progress: "In progress", completed: "Completed" };
const dateLabel = (value: string) => new Date(value + "T12:00:00").toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Africa/Nairobi" });

export function ProjectMilestones({ projectId, studio, department = "other" }: { projectId: string; studio: boolean; department?: Department }) {
  const client = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const milestones = useQuery({
    queryKey: ["project-milestones", projectId],
    queryFn: async (): Promise<Milestone[]> => {
      const { data, error } = await db.from("project_milestones").select("id,title,description,due_date,status,sort_order,created_at").eq("project_id", projectId).order("sort_order", { ascending: true }).order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Milestone[];
    },
    refetchInterval: 30000,
  });

  const seedPlan = useMutation({
    mutationFn: async () => {
      if ((milestones.data ?? []).length) throw new Error("A stage plan already exists for this project.");
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please sign in again.");
      const { error } = await db.from("project_milestones").insert(stagePlans[department].map((stage, index) => ({
        project_id: projectId, title: stage.title, description: stage.description,
        status: index === 0 ? "in_progress" : "planned", sort_order: index * 10, created_by: auth.user.id,
      })));
      if (error) throw new Error(error.message || "The recommended stage plan could not be created.");
    },
    onSuccess: async () => {
      setError("");
      await client.invalidateQueries({ queryKey: ["project-milestones", projectId] });
      await client.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: reason => setError(reason instanceof Error ? reason.message : "The stage plan could not be created."),
  });

  const add = useMutation({
    mutationFn: async () => {
      const cleanTitle = title.trim();
      if (cleanTitle.length < 3 || cleanTitle.length > 140) throw new Error("Milestone titles must be 3–140 characters.");
      if (description.length > 2000) throw new Error("Milestone descriptions must be 2,000 characters or fewer.");
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please sign in again.");
      const nextOrder = ((milestones.data ?? []).reduce((max, item) => Math.max(max, item.sort_order), 0)) + 10;
      const { error } = await db.from("project_milestones").insert({
        project_id: projectId,
        title: cleanTitle,
        description: description.trim(),
        due_date: dueDate || null,
        status: "planned",
        sort_order: nextOrder,
        created_by: auth.user.id,
      });
      if (error) throw new Error(error.message || "The milestone could not be saved.");
    },
    onSuccess: async () => {
      setTitle(""); setDescription(""); setDueDate(""); setError("");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["project-milestones", projectId] }),
        client.invalidateQueries({ queryKey: ["project-messages", projectId] }),
        client.invalidateQueries({ queryKey: ["notifications"] }),
      ]);
    },
    onError: reason => setError(reason instanceof Error ? reason.message : "The milestone could not be saved."),
  });

  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: MilestoneStatus }) => {
      const { error } = await db.from("project_milestones").update({ status, updated_at: new Date().toISOString() }).eq("id", id).eq("project_id", projectId);
      if (error) throw new Error(error.message || "The milestone could not be updated.");
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["project-milestones", projectId] }),
        client.invalidateQueries({ queryKey: ["project-messages", projectId] }),
        client.invalidateQueries({ queryKey: ["notifications"] }),
      ]);
    },
    onError: reason => setError(reason instanceof Error ? reason.message : "The milestone could not be updated."),
  });

  const rows = milestones.data ?? [];
  const completed = rows.filter(item => item.status === "completed").length;
  if (!studio && !milestones.isLoading && !milestones.isError && rows.length === 0) return null;
  return <section id="project-milestones" className="mt-5 scroll-mt-24 rounded-2xl border border-line bg-card p-5 sm:p-6" aria-label="Project milestones">
    <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-muted-foreground">PROJECT PLAN</p><h2 className="mt-1 font-display text-xl">Milestones</h2><p className="mt-1 text-sm text-muted-foreground">{rows.length ? `${completed} of ${rows.length} milestones completed` : "Key stages and agreed delivery checkpoints."}</p></div><Flag className="mt-1 h-5 w-5 text-muted-foreground" /></div>
    {rows.length > 0 && <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-foreground transition-[width]" style={{ width: `${(completed / rows.length) * 100}%` }} /></div>}
    {milestones.isLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading milestones…</p> : milestones.isError ? <div className="mt-4"><p role="alert" className="text-sm text-destructive">Milestones could not be loaded. Refresh and try again.</p><Button className="mt-2" size="sm" variant="outline" onClick={() => void milestones.refetch()}>Try again</Button></div> : rows.length === 0 ? <div className="mt-3 rounded-lg bg-muted/30 px-3 py-2"><p className="text-xs text-muted-foreground">{studio ? "No milestones added yet. Publish a stage plan or add a custom milestone when the project is ready." : "The studio has not added milestones yet."}</p>{studio && <Button type="button" size="sm" variant="outline" className="mt-2 h-8" disabled={seedPlan.isPending} onClick={() => { setError(""); seedPlan.mutate(); }}>{seedPlan.isPending ? "Publishing…" : `Use ${department === "motion" ? "Motion" : department === "printing" ? "Print" : department === "design" ? "Design" : "Project"} stage plan`}</Button>}</div> : <ol className="mt-4 space-y-3">{rows.map((item,index) => <li key={item.id} className="flex gap-3 rounded-xl border border-line p-3"><div className="mt-0.5 shrink-0">{item.status === "completed" ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : item.status === "in_progress" ? <Clock3 className="h-5 w-5 text-foreground" /> : <Circle className="h-5 w-5 text-muted-foreground" />}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><p className="text-sm font-semibold">{index + 1}. {item.title}</p>{item.description && <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{item.description}</p>}<p className="mt-2 text-[10px] text-muted-foreground">Next owner: <span className="font-semibold text-foreground">{item.status === "completed" ? "Studio" : item.status === "in_progress" && /proof|review|approval|sample/i.test(item.title) ? "You" : "Studio"}</span></p></div><span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium">{statusLabel[item.status]}</span></div>{item.due_date && <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />Target: {dateLabel(item.due_date)}</p>}{studio && <div className="mt-3 flex items-center gap-2"><Label htmlFor={`milestone-status-${item.id}`} className="text-xs text-muted-foreground">Status</Label><select id={`milestone-status-${item.id}`} value={item.status} disabled={update.isPending} onChange={event => update.mutate({ id: item.id, status: event.target.value as MilestoneStatus })} className="h-9 min-w-0 rounded-lg border border-input bg-background px-2 text-xs"><option value="planned">Planned</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></div>}</div></li>)}</ol>}
    {studio && <form className="mt-5 space-y-3 border-t border-line pt-5" onSubmit={event => { event.preventDefault(); setError(""); add.mutate(); }}><h3 className="text-sm font-semibold">Add a milestone</h3><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1 sm:col-span-2"><Label htmlFor={`milestone-title-${projectId}`}>Milestone title</Label><Input id={`milestone-title-${projectId}`} value={title} onChange={event => setTitle(event.target.value)} maxLength={140} minLength={3} required placeholder="e.g. First design concepts" /></div><div className="space-y-1 sm:col-span-2"><Label htmlFor={`milestone-description-${projectId}`}>Description (optional)</Label><Textarea id={`milestone-description-${projectId}`} value={description} onChange={event => setDescription(event.target.value)} maxLength={2000} rows={2} placeholder="What will be delivered at this stage?" /></div><div className="space-y-1"><Label htmlFor={`milestone-date-${projectId}`}>Target date (optional)</Label><Input id={`milestone-date-${projectId}`} type="date" value={dueDate} onChange={event => setDueDate(event.target.value)} /></div></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" size="sm" variant="brand" disabled={add.isPending}><Plus className="mr-2 h-4 w-4" />{add.isPending ? "Saving…" : "Add milestone"}</Button></form>}
    {!studio && error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
  </section>;
}
