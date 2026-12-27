import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, RefreshCw } from "lucide-react";
import { serviceCatalog } from "@/lib/service-catalog";

type Review = { id: string; rating: number; comment: string; created_at: string };

export function ProjectReview({ projectId, studio, serviceSlug = "", projectTitle = "Completed project" }: { projectId: string; studio: boolean; serviceSlug?: string; projectTitle?: string }) {
  const client = useQueryClient();
  const department = serviceCatalog.find(item => item.slug === serviceSlug)?.department;
  const reorderRoute = department === "motion" ? "/services/motion" : department === "printing" ? "/services/printing" : "/services/design";
  const reorderLink = <div className="mt-5 border-t border-line pt-4"><p className="text-sm font-semibold">Need another version?</p><p className="mt-1 text-xs text-muted-foreground">Start a similar project and reference this completed order.</p><a href={`${reorderRoute}?reorderFrom=${encodeURIComponent(projectId)}&projectTitle=${encodeURIComponent(projectTitle)}`} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-4 text-xs font-semibold hover:bg-muted"><RefreshCw className="h-3.5 w-3.5"/>Start a similar order</a></div>;
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const review = useQuery({
    queryKey: ["project-review", projectId],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("project_reviews")
        .select("id,rating,comment,created_at").eq("project_id", projectId).maybeSingle();
      if (error) throw error;
      return data as Review | null;
    },
  });
  const submit = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any).rpc("submit_project_review", {
        p_project_id: projectId,
        p_rating: rating,
        p_comment: comment.trim(),
      });
      if (error) throw new Error(error.message || "Your rating could not be saved.");
    },
    onSuccess: async () => {
      setError("");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["project-review", projectId] }),
        client.invalidateQueries({ queryKey: ["project-messages", projectId] }),
        client.invalidateQueries({ queryKey: ["notifications"] }),
      ]);
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Your rating could not be saved."),
  });

  if (review.isLoading) return <section id="project-review" className="mt-5 rounded-2xl border border-line bg-card p-5"><p className="text-sm text-muted-foreground">Loading project feedback…</p></section>;
  if (review.isError) return <section id="project-review" className="mt-5 rounded-2xl border border-line bg-card p-5"><p role="alert" className="text-sm text-destructive">Project feedback could not be loaded. Refresh and try again.</p></section>;
  if (review.data) return <section id="project-review" className="mt-5 rounded-2xl border border-line bg-card p-5 sm:p-6"><p className="text-xs font-semibold uppercase tracking-[.14em] text-muted-foreground">PROJECT FEEDBACK</p><h2 className="mt-1 font-display text-xl">Customer rating</h2><div className="mt-3 flex items-center gap-1" aria-label={review.data.rating + " out of 5 stars"}>{Array.from({ length: 5 }, (_, index) => <Star key={index} className={index < review.data!.rating ? "h-5 w-5 fill-amber-400 text-amber-500" : "h-5 w-5 text-muted-foreground/30"} />)}<span className="ml-2 text-sm font-semibold">{review.data.rating}/5</span></div>{review.data.comment && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{review.data.comment}</p>}<p className="mt-3 text-xs text-muted-foreground">Submitted {new Date(review.data.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" })}</p>{!studio && reorderLink}</section>;
  if (studio) return <section id="project-review" className="mt-5 rounded-2xl border border-line bg-card p-5"><p className="text-xs font-semibold uppercase tracking-[.14em] text-muted-foreground">PROJECT FEEDBACK</p><h2 className="mt-1 font-display text-xl">Awaiting customer rating</h2><p className="mt-2 text-sm text-muted-foreground">The customer can rate this completed project from their portal.</p></section>;

  return <section id="project-review" className="mt-5 rounded-2xl border border-line bg-card p-5 sm:p-6"><p className="text-xs font-semibold uppercase tracking-[.14em] text-muted-foreground">PROJECT COMPLETE</p><h2 className="mt-1 font-display text-xl">How did we do?</h2><p className="mt-2 text-sm text-muted-foreground">Your feedback helps us improve the next project. This rating is shared privately with the Muchera studio team.</p><div className="mt-4 flex items-center gap-2" role="group" aria-label="Choose a rating from one to five stars">{Array.from({ length: 5 }, (_, index) => <button key={index} type="button" onClick={() => setRating(index + 1)} aria-label={index + 1 + " stars"} aria-pressed={rating === index + 1} className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"><Star className={index < rating ? "h-7 w-7 fill-amber-400 text-amber-500" : "h-7 w-7 text-muted-foreground/40"} /></button>)}<span className="ml-1 text-sm font-medium">{rating}/5</span></div><label className="mt-4 block space-y-2 text-sm font-medium">Optional comment<Textarea value={comment} onChange={event => setComment(event.target.value)} maxLength={1200} rows={3} placeholder="What went well? What could we improve?" /></label>{error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}<Button type="button" variant="brand" size="pill" className="mt-4" disabled={submit.isPending} onClick={() => { setError(""); submit.mutate(); }}>{submit.isPending ? "Submitting…" : "Submit rating"}</Button>{reorderLink}</section>;
}
