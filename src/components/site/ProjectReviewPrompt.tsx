import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { MessageSquareQuote, Star, RefreshCw } from "lucide-react";
import { serviceCatalog } from "@/lib/service-catalog";

const db = supabase as unknown as { from: (table: string) => any; rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: any; error: { message: string } | null }> };
type Review = { id: string; rating: number; comment: string; created_at: string };

export function ProjectReviewPrompt({ projectId, serviceSlug, projectTitle }: { projectId: string; serviceSlug: string; projectTitle: string }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const project = useQuery({
    queryKey: ["project-review-eligibility", projectId],
    queryFn: async () => {
      const { data, error } = await db.from("client_projects").select("id,status,service_slug").eq("id", projectId).single();
      if (error) throw error;
      return data as { id: string; status: string; service_slug: string };
    },
  });
  const review = useQuery({
    queryKey: ["project-review", projectId],
    queryFn: async (): Promise<Review | null> => {
      const { data, error } = await db.from("project_reviews").select("id,rating,comment,created_at").eq("project_id", projectId).maybeSingle();
      if (error) throw error;
      return data as Review | null;
    },
    enabled: project.data?.status === "delivered",
  });
  const submit = useMutation({
    mutationFn: async () => {
      const { data, error } = await db.rpc("submit_project_review", { p_project_id: projectId, p_rating: rating, p_comment: comment.trim() });
      if (error) throw error;
      return data;
    },
    onSuccess: async () => { setError(""); await qc.invalidateQueries({ queryKey: ["project-review", projectId] }); await qc.invalidateQueries({ queryKey: ["project-activity-timeline", projectId] }); await qc.invalidateQueries({ queryKey: ["notifications"] }); },
    onError: (cause) => setError(cause instanceof Error ? cause.message : "Your review could not be saved. Please try again."),
  });
  if (project.isLoading || project.data?.status !== "delivered") return null;
  const department = serviceCatalog.find(item => item.slug === (project.data?.service_slug ?? serviceSlug))?.department;
  const route = department === "motion" ? "/services/motion" : department === "printing" ? "/services/printing" : "/services/design";
  return <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
    <div className="flex items-center gap-2"><MessageSquareQuote className="h-4 w-4"/><h3 className="font-semibold">How did we do?</h3></div>
    <p className="mt-1 text-xs text-muted-foreground">Your feedback helps Muchera Origin improve the next project.</p>
    {review.isLoading ? <p className="mt-3 text-sm text-muted-foreground">Checking your review…</p> : review.data ? <div className="mt-4 rounded-xl bg-muted/40 p-4"><div className="flex items-center gap-1" aria-label={`${review.data.rating} out of 5 stars`}>{Array.from({length:5},(_,i)=><Star key={i} className={`h-4 w-4 ${i < review.data!.rating ? "fill-current text-amber-500" : "text-muted-foreground"}`}/>)}</div><p className="mt-2 text-sm">{review.data.comment || "Thank you for choosing Muchera Origin."}</p><p className="mt-2 text-[10px] text-muted-foreground">Review submitted {new Date(review.data.created_at).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium"})}</p></div> : <div className="mt-4 space-y-3"><div className="flex items-center gap-2" role="group" aria-label="Rate your project">{[1,2,3,4,5].map(value=><button key={value} type="button" aria-label={`${value} star`} aria-pressed={rating===value} onClick={()=>setRating(value)} className="rounded-lg p-1.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Star className={`h-7 w-7 ${value<=rating ? "fill-amber-400 text-amber-500" : "text-muted-foreground"}`}/></button>)}</div><textarea value={comment} onChange={event=>setComment(event.target.value)} maxLength={1200} rows={3} placeholder="What went well? Anything we could improve?" className="w-full rounded-xl border border-line bg-background p-3 text-sm"/><Button type="button" size="sm" variant="brand" disabled={submit.isPending} onClick={()=>{setError("");submit.mutate();}}>{submit.isPending?"Submitting…":"Submit review"}</Button>{error && <p role="alert" className="text-xs text-destructive">{error}</p>}</div>}
    <div className="mt-5 border-t border-line pt-4"><p className="text-sm font-semibold">Need another version?</p><p className="mt-1 text-xs text-muted-foreground">Start a similar project and reference this completed order.</p><a href={`${route}?reorderFrom=${encodeURIComponent(projectId)}&projectTitle=${encodeURIComponent(projectTitle)}`} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-4 text-xs font-semibold hover:bg-muted"><RefreshCw className="h-3.5 w-3.5"/>Start a similar order</a></div>
  </section>;
}
