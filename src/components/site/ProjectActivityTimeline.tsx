import { useQuery } from "@tanstack/react-query";
import { Activity, CheckCircle2, Clock3, FileText, MessageSquare, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type EventRow = { id: string; body: string; created_at: string; metadata: Record<string, unknown> | null };
const db = supabase as unknown as { from: (table: string) => any };
const eventLabel = (event: EventRow) => {
  const type = String(event.metadata?.['event_type'] ?? "");
  const labels: Record<string,string> = {
    enquiry_received:"Enquiry received", quote_sent:"Quote sent", payment_paid:"Payment confirmed",
    proof_sent:"Proof submitted", approved:"Proof approved", changes_requested:"Changes requested",
    completed:"Project delivered", project_status:"Project status updated", review_submitted:"Client review",
  };
  return labels[type] ?? "Project update";
};
const eventIcon = (event: EventRow) => {
  const type = String(event.metadata?.['event_type'] ?? "");
  if (type.includes("payment")) return Wallet;
  if (type.includes("proof") || type === "approved" || type === "changes_requested") return FileText;
  if (type === "completed" || type === "review_submitted") return CheckCircle2;
  if (type === "enquiry_received" || type === "quote_sent") return MessageSquare;
  return Activity;
};

export function ProjectActivityTimeline({ projectId }: { projectId: string }) {
  const query = useQuery({
    queryKey: ["project-activity-timeline", projectId],
    queryFn: async () => {
      const { data, error } = await db.from("project_messages")
        .select("id,body,created_at,metadata")
        .eq("project_id", projectId).eq("kind", "event")
        .order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as EventRow[];
    },
    refetchInterval: 60000,
  });
  return <section className="rounded-xl border border-line/70 bg-card p-4">
    <div className="flex items-center gap-2"><Activity className="h-4 w-4"/><h3 className="font-semibold">Project activity</h3><span className="ml-auto text-[10px] text-muted-foreground">Latest 50 events</span></div>
    <p className="mt-1 text-xs text-muted-foreground">A shared history of important project milestones and decisions.</p>
    {query.isLoading ? <p className="mt-3 text-xs text-muted-foreground">Loading project history…</p>
      : query.isError ? <div className="mt-3 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground" role="status">Project activity is temporarily unavailable. <button type="button" className="ml-1 font-semibold underline" onClick={() => void query.refetch()}>Try again</button></div>
      : query.data?.length ? <ol className="mt-4 space-y-0">{query.data.map((event,index) => { const Icon=eventIcon(event); return <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0"><span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-muted"><Icon className="h-4 w-4"/></span><div className="min-w-0 flex-1 pt-0.5"><p className="text-xs font-semibold">{eventLabel(event)}</p><p className="mt-1 break-words text-xs text-muted-foreground">{event.body}</p><time className="mt-1 block text-[10px] text-muted-foreground">{new Date(event.created_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Nairobi"})}</time></div>{index < (query.data?.length ?? 0)-1 && <span className="absolute left-4 top-8 h-[calc(100%-1.5rem)] w-px bg-border"/>}</li>; })}</ol>
      : <div className="mt-4 rounded-lg border border-dashed p-5 text-center"><Clock3 className="mx-auto h-5 w-5 text-muted-foreground"/><p className="mt-2 text-xs text-muted-foreground">Project updates will appear here as work progresses.</p></div>}
  </section>;
}
