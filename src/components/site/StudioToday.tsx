import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { buildTodayList, type TodayItem, type TodaySources } from "@/lib/studio-today";

const db = supabase as unknown as { from: (table: string) => any };

async function rows<T>(query: PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as T[];
}

async function loadSources(): Promise<{ sources: TodaySources; incomplete: boolean }> {
  const results = await Promise.allSettled([
    rows<TodaySources["tasks"][number]>(db.from("studio_tasks").select("id,title,status,due_at,created_at").neq("status", "done").limit(500)),
    rows<TodaySources["enquiries"][number]>(db.from("service_enquiries").select("id,customer_name,service_name,status,created_at").eq("status", "new").limit(200)),
    rows<TodaySources["projects"][number]>(db.from("client_projects").select("id,title,contact_name,user_id,status,progress_note,created_at").order("updated_at", { ascending: false }).limit(200)),
    rows<TodaySources["messages"][number]>(db.from("project_messages").select("project_id,sender_id,created_at,deleted_at").order("created_at", { ascending: false }).limit(1000)),
    rows<TodaySources["orders"][number]>(db.from("print_orders").select("id,order_number,customer_name,status,preferred_date,paid_at,created_at").in("status", ["paid", "processing", "ready"]).limit(200)),
    rows<TodaySources["tickets"][number]>(db.from("client_support_tickets").select("id,subject,client_email,status,created_at").in("status", ["open", "in_progress"]).limit(200)),
  ]);
  const value = <T,>(index: number) => {
    const result = results[index];
    return result?.status === "fulfilled" ? (result.value as T[]) : [];
  };
  return {
    sources: { tasks: value(0), enquiries: value(1), projects: value(2), messages: value(3), orders: value(4), tickets: value(5) },
    incomplete: results.some(result => result.status === "rejected"),
  };
}

export function StudioToday({ onOpen }: { onOpen: (item: TodayItem) => void }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const today = useQuery({ queryKey: ["studio-today"], queryFn: loadSources, refetchInterval: 30000 });
  const items = today.data ? buildTodayList(today.data.sources) : [];
  const lateCount = items.filter(item => item.late).length;

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["studio-today"] }),
      queryClient.invalidateQueries({ queryKey: ["studio-tasks"] }),
    ]);
  }

  async function addTask(event: React.FormEvent) {
    event.preventDefault();
    if (title.trim().length < 3) { toast.error("Write at least 3 characters."); return; }
    setSaving(true);
    const { data } = await supabase.auth.getUser();
    const day = date || new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const { error } = data.user
      ? await db.from("studio_tasks").insert({ title: title.trim(), due_at: new Date(`${day}T17:00:00+03:00`).toISOString(), assigned_to: data.user.id, created_by: data.user.id })
      : { error: new Error("Signed out") };
    setSaving(false);
    if (error) { toast.error("The task could not be saved."); return; }
    setTitle(""); setDate("");
    toast.success("Task added.");
    await refresh();
  }

  async function finishTask(id: string) {
    const { error } = await db.from("studio_tasks").update({ status: "done" }).eq("id", id);
    if (error) { toast.error("The task could not be updated."); return; }
    await refresh();
  }

  return <section aria-label="Today" className="mb-6 rounded-2xl border border-line bg-card p-4 sm:p-6">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="font-display text-2xl">Today</h2>
      {today.data && <p className="text-xs text-muted-foreground">{items.length} open{lateCount > 0 && <span className="font-semibold text-destructive"> · {lateCount} late</span>}</p>}
    </div>
    <form onSubmit={addTask} className="mt-3 flex flex-wrap gap-2">
      <Input aria-label="New task" value={title} onChange={event => setTitle(event.target.value)} maxLength={160} placeholder="Add: what, and for whom" className="min-w-0 flex-1 basis-full sm:basis-0" />
      <Input aria-label="Due date (today if empty)" type="date" value={date} onChange={event => setDate(event.target.value)} className="w-40" />
      <Button type="submit" variant="brand" disabled={saving}>Add</Button>
    </form>
    {today.isLoading && <p className="mt-4 text-sm text-muted-foreground">Checking what needs you…</p>}
    {(today.isError || today.data?.incomplete) && <p role="alert" className="mt-4 text-sm text-destructive">Some records could not be loaded, so this list may be incomplete.</p>}
    {today.data && !today.data.incomplete && items.length === 0 && <p className="mt-4 text-sm text-muted-foreground">All clear for today.</p>}
    <ul className="mt-4 space-y-2">
      {items.map(item => <li key={item.key} className="flex items-center gap-2 rounded-xl bg-muted/60 p-2">
        {item.kind === "task" && <button type="button" aria-label={`Mark done: ${item.title}`} onClick={() => void finishTask(item.id)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-card"><Check className="h-4 w-4" /></button>}
        <button type="button" onClick={() => onOpen(item)} className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 px-1 text-left">
          <span className="min-w-0"><span className="block truncate text-sm font-medium">{item.title}</span><span className="block truncate text-xs text-muted-foreground">{item.late && <span className="font-semibold text-destructive">Late · </span>}{item.detail}</span></span>
          <ArrowUpRight className="h-4 w-4 shrink-0" />
        </button>
      </li>)}
    </ul>
  </section>;
}
