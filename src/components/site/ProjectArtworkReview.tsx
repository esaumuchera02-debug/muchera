import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { createArtworkReview, respondToArtworkReview } from "@/lib/project-artwork.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Check, Download, FileImage, MessageSquare, Upload } from "lucide-react";

type ArtworkReview = { id: string; version: number; file_path: string; file_name: string; status: "pending" | "approved" | "changes_requested"; client_comment: string | null; created_at: string; reviewed_at: string | null };
const statusText = { pending: "Awaiting your review", approved: "Approved", changes_requested: "Changes requested" };

export function ProjectArtworkReview({ projectId, studio, reviewType = "design" }: { projectId: string; studio: boolean; reviewType?: "motion" | "design" | "print" }) {
  const reviewTitle = reviewType === "motion" ? "Draft & edit review" : reviewType === "design" ? "Design & artwork review" : "Artwork approvals";
  const reviewHint = reviewType === "motion" ? "Review each edit and leave timestamped notes, e.g. 0:18 — trim pause." : reviewType === "design" ? "Review each design version and leave clear, version-by-version feedback." : "Review each artwork version and record your approval or requested changes.";
  const qc = useQueryClient();
  const [comment, setComment] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [urls, setUrls] = useState<Record<string,string>>({});
  const create = useServerFn(createArtworkReview);
  const respond = useServerFn(respondToArtworkReview);
  const query = useQuery({
    queryKey: ["project-artwork-reviews", projectId],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("project_artwork_reviews").select("id,version,file_path,file_name,status,client_comment,created_at,reviewed_at").eq("project_id", projectId).order("version", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ArtworkReview[];
    },
    refetchInterval: 30000,
  });
  const responseMutation = useMutation({
    mutationFn: (input: { id: string; status: "approved" | "changes_requested"; comment: string }) => respond({ data: input }),
    onSuccess: async () => { setComment(""); await qc.invalidateQueries({ queryKey: ["project-artwork-reviews", projectId] }); await qc.invalidateQueries({ queryKey: ["notifications"] }); await qc.invalidateQueries({ queryKey: ["project", projectId] }); await qc.invalidateQueries({ queryKey: ["projects"] }); },
    onError: () => setError("Your response could not be saved. Refresh and try again."),
  });
  async function uploadArtwork(file: File) {
    setError("");
    const ext = { "application/pdf":"pdf", "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp" }[file.type];
    if (!ext || !file.size || file.size > 20 * 1024 * 1024 || file.name.length > 180) { setError("Choose a PDF, JPG, PNG or WebP file up to 20 MB."); return; }
    setUploading(true);
    let uploadedPath: string | null = null;
    let reviewCreated = false;
    try {
      const path = `${projectId}/${crypto.randomUUID()}.${ext}`;
      const uploaded = await supabase.storage.from("project-deliveries").upload(path, file, { contentType: file.type, upsert: false });
      if (uploaded.error) throw uploaded.error;
      uploadedPath = path;
      const nextVersion = Math.max(0, ...(query.data ?? []).map(item => item.version)) + 1;
      await create({ data: { projectId, filePath: path, fileName: file.name, version: nextVersion } });
      reviewCreated = true;
      await qc.invalidateQueries({ queryKey: ["project-artwork-reviews", projectId] });
      await qc.invalidateQueries({ queryKey: ["project", projectId] });
      await qc.invalidateQueries({ queryKey: ["projects"] });
    } catch (e) {
      // Do not leave an unreferenced private object when the review row was not created.
      if (uploadedPath && !reviewCreated) {
        const cleanup = await supabase.storage.from("project-deliveries").remove([uploadedPath]);
        if (cleanup.error) console.warn("Could not clean up an unreferenced project artwork upload.", cleanup.error);
      }
      setError(e instanceof Error ? e.message : "Artwork could not be shared. Please try again.");
    } finally { setUploading(false); }
  }
  async function signedUrl(path: string) {
    if (urls[path]) return;
    const { data, error } = await supabase.storage.from("project-deliveries").createSignedUrl(path, 900);
    if (error || !data?.signedUrl) { setError("This artwork preview is temporarily unavailable."); return; }
    setUrls(current => ({ ...current, [path]: data.signedUrl }));
  }
  const rows = query.data ?? [];
  return <section className="mt-4 rounded-2xl border border-line bg-card p-5 sm:p-6">
    <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-xl">{reviewTitle}</h2><p className="mt-1 text-xs text-muted-foreground">{reviewHint} {studio ? "Share numbered versions and collect a recorded client decision." : "Your feedback is saved against the version you review."}</p></div><FileImage className="h-5 w-5 text-muted-foreground" /></div>
    {query.isLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading artwork…</p> : query.isError ? <p role="alert" className="mt-4 text-sm text-destructive">Artwork reviews could not be loaded.</p> : rows.length === 0 ? <p className="mt-4 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">{studio ? "No artwork versions shared yet." : "The studio has not shared artwork for approval yet."}</p> : <div className="mt-4 space-y-3">{rows.map(row => <article key={row.id} className="rounded-xl border border-line bg-background p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">Version {row.version}</p><p className="mt-0.5 break-all text-xs text-muted-foreground">{row.file_name}</p></div><span className={`rounded-full px-3 py-1 text-xs font-medium ${row.status === "approved" ? "bg-emerald-500/10 text-emerald-700" : row.status === "changes_requested" ? "bg-amber-500/10 text-amber-700" : "bg-muted text-foreground"}`}>{statusText[row.status]}</span></div>
      <div className="mt-3 flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={() => void signedUrl(row.file_path)}>Preview / open file</Button>{urls[row.file_path] && <a className="inline-flex min-h-9 items-center gap-2 rounded-md border border-line px-3 text-sm font-medium" href={urls[row.file_path]} target="_blank" rel="noreferrer"><Download className="h-4 w-4" />Open securely</a>}</div>
      {row.client_comment && <p className="mt-3 rounded-lg bg-muted/50 p-3 text-sm"><span className="font-medium">Client feedback: </span>{row.client_comment}</p>}
      {!studio && row.status === "pending" && <div className="mt-4 space-y-3"><Textarea value={comment} onChange={event => setComment(event.target.value)} maxLength={2000} rows={3} placeholder={reviewType === "motion" ? "0:18 — trim the pause; 0:42 — lower the music…" : "Optional feedback or requested changes…"} /><div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="brand" disabled={responseMutation.isPending} onClick={() => { setError(""); responseMutation.mutate({ id: row.id, status: "approved", comment }); }}><Check className="h-4 w-4" />Approve artwork</Button><Button type="button" size="sm" variant="outline" disabled={responseMutation.isPending || !comment.trim()} onClick={() => { setError(""); responseMutation.mutate({ id: row.id, status: "changes_requested", comment }); }}><MessageSquare className="h-4 w-4" />Request changes</Button></div><p className="text-xs text-muted-foreground">Approval is recorded against this version. Request changes with a comment so the studio knows what to adjust.</p></div>}
      <p className="mt-3 text-[11px] text-muted-foreground">Shared {new Date(row.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})}{row.reviewed_at ? ` · Responded ${new Date(row.reviewed_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})}` : ""}</p>
    </article>)}</div>}
    {studio && <div className="mt-5 border-t border-line pt-4"><label htmlFor={`artwork-upload-${projectId}`} className="mb-2 flex items-center gap-2 text-sm font-semibold"><Upload className="h-4 w-4" />{reviewType === "motion" ? "Share a new edit version" : reviewType === "design" ? "Share a new design version" : "Share a new artwork version"}</label><input id={`artwork-upload-${projectId}`} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" disabled={uploading} onChange={event => { const file = event.target.files?.[0]; if (file) void uploadArtwork(file); event.target.value = ""; }} className="block w-full rounded-xl border border-line bg-background p-3 text-sm" /><p className="mt-2 text-xs text-muted-foreground">PDF, JPG, PNG or WebP · up to 20 MB. Each upload becomes a new version; older decisions remain in the history.</p></div>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
    {responseMutation.isSuccess && <p role="status" className="mt-3 text-sm text-muted-foreground">Your artwork response has been recorded and sent to the studio workspace.</p>}
  </section>;
}
