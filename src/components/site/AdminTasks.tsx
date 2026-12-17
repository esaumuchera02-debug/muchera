import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CalendarClock, Check, Circle, Clock3, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type Task = { id: string; title: string; description: string; status: "todo" | "in_progress" | "done"; priority: "low" | "normal" | "high" | "urgent"; due_at: string | null; project_id: string | null; assigned_to: string | null; created_at: string };
type Project = { id: string; title: string };
const db = supabase as unknown as { from: (table: string) => any };
const priorityClass: Record<Task["priority"], string> = { low: "text-muted-foreground", normal: "text-foreground", high: "text-amber-700", urgent: "text-destructive" };
function dueState(value: string | null, status: string) {
  if (!value || status === "done") return "No deadline";
  const due = new Date(value).getTime();
  const delta = due - Date.now();
  if (delta < 0) return "Overdue";
  if (delta < 86400000) return "Due today";
  if (delta < 172800000) return "Due tomorrow";
  return new Date(value).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium"});
}
export function AdminTasks() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("normal");
  const [projectId, setProjectId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<"all" | "open" | "overdue" | "done">("open");
  const [error, setError] = useState("");
  const tasks = useQuery({
    queryKey: ["studio-tasks"],
    queryFn: async () => {
      const { data, error } = await db.from("studio_tasks").select("*").order("due_at", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Task[];
    },
    refetchInterval: 30000,
  });
  const projects = useQuery({
    queryKey: ["studio-task-project-options"],
    queryFn: async () => {
      const { data, error } = await supabase.from("client_projects").select("id,title").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data as Project[];
    },
  });
  const rows = tasks.data ?? [];
  const overdue = rows.filter(task => task.status !== "done" && task.due_at && new Date(task.due_at).getTime() < Date.now());
  const dueSoon = rows.filter(task => task.status !== "done" && task.due_at && new Date(task.due_at).getTime() >= Date.now() && new Date(task.due_at).getTime() < Date.now() + 86400000);
  const shown = rows.filter(task => filter === "all" || (filter === "open" ? task.status !== "done" : filter === "done" ? task.status === "done" : task.status !== "done" && !!task.due_at && new Date(task.due_at).getTime() < Date.now()));
  async function createTask(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (title.trim().length < 3) { setError("Add a task title of at least 3 characters."); return; }
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) { setError("Your session expired. Sign in again."); return; }
    const due = dueDate ? new Date(`${dueDate}T17:00:00+03:00`).toISOString() : null;
    const { error } = await db.from("studio_tasks").insert({ title: title.trim(), description: description.trim(), due_at: due, priority, project_id: projectId || null, assigned_to: user.user.id, created_by: user.user.id });
    if (error) { setError("The task could not be saved. Please try again."); return; }
    setTitle(""); setDescription(""); setDueDate(""); setPriority("normal"); setProjectId(""); setShowForm(false);
    await qc.invalidateQueries({ queryKey: ["studio-tasks"] });
    toast.success("Task created.");
  }
  async function updateTask(id: string, patch: Partial<Task>) {
    const { error } = await db.from("studio_tasks").update(patch).eq("id", id);
    if (error) { setError("The task could not be updated."); toast.error("The task could not be updated."); return; }
    await qc.invalidateQueries({ queryKey: ["studio-tasks"] });
    setError("");
    toast.success("Task updated.");
  }
  async function deleteTask(id: string, taskTitle: string) {
    if (!window.confirm(`Delete “${taskTitle}”? This cannot be undone.`)) return;
    const { error } = await db.from("studio_tasks").delete().eq("id", id);
    if (error) { setError("The task could not be deleted."); toast.error("The task could not be deleted."); return; }
    await qc.invalidateQueries({ queryKey: ["studio-tasks"] });
    setError("");
    toast.success("Task deleted.");
  }
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">STUDIO OPERATIONS</p><h2 className="mt-1 font-display text-3xl">Tasks & deadlines</h2><p className="mt-1 text-sm text-muted-foreground">Keep follow-ups and delivery actions visible instead of relying on memory.</p></div><Button variant="brand" onClick={() => setShowForm(value => !value)}><Plus className="mr-1 h-4 w-4" />New task</Button></div>
    <div className="mt-5 grid grid-cols-3 gap-3">{[{label:"Open tasks",value:rows.filter(task=>task.status!=="done").length},{label:"Overdue",value:overdue.length},{label:"Due today",value:dueSoon.length}].map(item=><div key={item.label} className="rounded-2xl border border-line bg-card p-4"><p className="font-display text-2xl">{item.value}</p><p className="mt-1 text-xs text-muted-foreground">{item.label}</p></div>)}</div>
    {(overdue.length > 0 || dueSoon.length > 0) && <div className="mt-4 flex flex-wrap gap-2">{overdue.length > 0 && <span className="inline-flex items-center gap-2 rounded-full bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive"><AlertTriangle className="h-3.5 w-3.5" />{overdue.length} overdue</span>}{dueSoon.length > 0 && <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-800"><CalendarClock className="h-3.5 w-3.5" />{dueSoon.length} due today</span>}</div>}
    {showForm && <form onSubmit={createTask} className="mt-5 grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2"><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="task-title">Task</Label><Input id="task-title" value={title} onChange={event=>setTitle(event.target.value)} maxLength={160} placeholder="e.g. Send first draft to client" required /></div><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="task-description">Notes</Label><Textarea id="task-description" value={description} onChange={event=>setDescription(event.target.value)} maxLength={3000} rows={3} placeholder="What needs to happen?" /></div><div className="grid gap-1.5"><Label htmlFor="task-due">Due date</Label><Input id="task-due" type="date" value={dueDate} onChange={event=>setDueDate(event.target.value)} /></div><div className="grid gap-1.5"><Label htmlFor="task-priority">Priority</Label><select id="task-priority" value={priority} onChange={event=>setPriority(event.target.value as Task["priority"])} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></div><div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="task-project">Related project (optional)</Label><select id="task-project" value={projectId} onChange={event=>setProjectId(event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="">No linked project</option>{(projects.data??[]).map(project=><option key={project.id} value={project.id}>{project.title}</option>)}</select></div><div className="flex flex-wrap items-center gap-2 sm:col-span-2"><Button type="submit">Save task</Button><Button type="button" variant="outline" onClick={()=>setShowForm(false)}>Cancel</Button>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</div></form>}
    <div className="mt-6 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter tasks">{([{id:"open",label:"Open"},{id:"overdue",label:"Overdue"},{id:"done",label:"Completed"},{id:"all",label:"All"}] as const).map(item=><button key={item.id} type="button" aria-pressed={filter===item.id} onClick={()=>setFilter(item.id)} className={`min-h-10 shrink-0 rounded-full border px-4 text-xs font-semibold ${filter===item.id?"border-foreground bg-foreground text-background":"border-line bg-card text-muted-foreground"}`}>{item.label}</button>)}</div>
    {tasks.isLoading && <p className="mt-5 text-sm text-muted-foreground">Loading tasks…</p>}
    {tasks.isError && <p role="alert" className="mt-5 text-sm text-destructive">Tasks could not be loaded. Apply the studio task migration and refresh.</p>}
    {!tasks.isLoading && !tasks.isError && shown.length===0 && <p className="mt-5 rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No tasks in this view.</p>}
    <div className="mt-4 space-y-2">{shown.map(task=><article key={task.id} className="flex flex-wrap items-start gap-3 rounded-2xl border border-line bg-card p-4"><button type="button" aria-label={task.status==="done"?"Reopen task":"Mark task complete"} onClick={()=>void updateTask(task.id,{status:task.status==="done"?"todo":"done"})} className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line hover:bg-muted">{task.status==="done"?<Check className="h-4 w-4"/>:task.status==="in_progress"?<Clock3 className="h-4 w-4"/>:<Circle className="h-4 w-4"/>}</button><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className={`text-sm font-semibold ${task.status==="done"?"line-through text-muted-foreground":""}`}>{task.title}</h3><span className={`text-[10px] font-semibold uppercase tracking-wider ${priorityClass[task.priority]}`}>{task.priority}</span></div>{task.description && <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">{task.description}</p>}<p className="mt-2 text-[11px] text-muted-foreground">{task.project_id ? projects.data?.find(project=>project.id===task.project_id)?.title ?? "Linked project" : "Studio task"} · {dueState(task.due_at,task.status)} · Assigned to you</p><div className="mt-2 flex gap-2"><select aria-label={`Status for ${task.title}`} value={task.status} onChange={event=>void updateTask(task.id,{status:event.target.value as Task["status"]})} className="h-8 rounded-md border border-input bg-background px-2 text-xs"><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option></select></div></div><Button type="button" variant="ghost" size="icon" aria-label={`Delete ${task.title}`} onClick={()=>void deleteTask(task.id,task.title)}><Trash2 className="h-4 w-4"/></Button></article>)}</div>
    {error && !showForm && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
  </section>;
}
