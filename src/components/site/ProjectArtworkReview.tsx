import { PRIVATE_LINK_TTL_SECONDS } from "@/lib/private-links";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { createArtworkReview, respondToArtworkReview } from "@/lib/project-artwork.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Check, Download, FileImage, MessageSquare, Upload, Clock3, MapPin } from "lucide-react";

type ArtworkReview = { id: string; version: number; file_path: string; file_name: string; status: "pending" | "approved" | "changes_requested"; client_comment: string | null; created_at: string; reviewed_at: string | null };
type Feedback = { id: string; review_id: string; body: string; timestamp_seconds: number | null; x_percent: number | null; y_percent: number | null; created_at: string };
const statusText = { pending: "Awaiting your review", approved: "Approved", changes_requested: "Changes requested" };
const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2,"0")}`;

export function ProjectArtworkReview({ projectId, studio, reviewType = "design" }: { projectId: string; studio: boolean; reviewType?: "motion" | "design" | "print" }) {
  const reviewTitle = reviewType === "motion" ? "Draft & edit review" : reviewType === "design" ? "Design & artwork review" : "Artwork approvals";
  const reviewHint = reviewType === "motion" ? "Play the edit and attach feedback to an exact timestamp." : reviewType === "design" ? "Open a proof and pin feedback directly to the part of the design you mean." : "Review each artwork version and record your approval or requested changes.";
  const qc = useQueryClient();
  const [comment, setComment] = useState("");
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string,string>>({});
  const [annotations, setAnnotations] = useState<Record<string,{x:number;y:number}>>({});
  const [timestamps, setTimestamps] = useState<Record<string,number>>({});
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareValue, setCompareValue] = useState(50);
  const videoRefs = useRef<Record<string,HTMLVideoElement | null>>({});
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
  const feedbackQuery = useQuery({
    queryKey: ["project-artwork-feedback", projectId],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("project_artwork_feedback").select("id,review_id,body,timestamp_seconds,x_percent,y_percent,created_at").eq("project_id", projectId).order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Feedback[];
    },
    refetchInterval: 30000,
  });
  const responseMutation = useMutation({
    mutationFn: (input: { id: string; status: "approved" | "changes_requested"; comment: string }) => respond({ data: input }),
    onSuccess: async () => { setComment(""); await qc.invalidateQueries({ queryKey: ["project-artwork-reviews", projectId] }); await qc.invalidateQueries({ queryKey: ["notifications"] }); await qc.invalidateQueries({ queryKey: ["project", projectId] }); await qc.invalidateQueries({ queryKey: ["projects"] }); },
    onError: () => setError("Your response could not be saved. Refresh and try again."),
  });
  const feedbackMutation = useMutation({
    mutationFn: async (input: { reviewId: string; body: string; timestampSeconds: number | null; x: number | null; y: number | null }) => {
      const { error } = await (supabase as any).rpc("add_project_artwork_feedback", { p_review_id: input.reviewId, p_body: input.body, p_timestamp_seconds: input.timestampSeconds, p_x_percent: input.x, p_y_percent: input.y });
      if (error) throw error;
    },
    onSuccess: async (_result, input) => {
      setFeedbackDrafts(current => ({ ...current, [input.reviewId]: "" }));
      setAnnotations(current => { const next = { ...current }; delete next[input.reviewId]; return next; });
      setTimestamps(current => { const next = { ...current }; delete next[input.reviewId]; return next; });
      await qc.invalidateQueries({ queryKey: ["project-artwork-feedback", projectId] });
      await qc.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: () => setError("Your proof feedback could not be saved. Refresh and try again."),
  });
  async function uploadArtwork(file: File) {
    setError("");
    const ext = { "application/pdf":"pdf", "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "video/mp4":"mp4", "video/webm":"webm" }[file.type];
    if (!ext || !file.size || file.size > 20 * 1024 * 1024 || file.name.length > 180) { setError("Choose a PDF, JPG, PNG, WebP, MP4 or WebM file up to 20 MB."); return; }
    setUploading(true);
    let uploadedPath: string | null = null;
    let reviewCreated = false;
    try {
      const path = `${projectId}/${crypto.randomUUID()}.${ext}`;
      const uploaded = await supabase.storage.from("project-deliveries").upload(path, file, { contentType: file.type, upsert: false });
      if (uploaded.error) throw uploaded.error;
      uploadedPath = path;
      await create({ data: { projectId, filePath: path, fileName: file.name } });
      reviewCreated = true;
      await qc.invalidateQueries({ queryKey: ["project-artwork-reviews", projectId] });
      await qc.invalidateQueries({ queryKey: ["project", projectId] });
      await qc.invalidateQueries({ queryKey: ["projects"] });
    } catch (e) {
      if (uploadedPath && !reviewCreated) {
        const cleanup = await supabase.storage.from("project-deliveries").remove([uploadedPath]);
        if (cleanup.error) console.warn("Could not clean up an unreferenced project artwork upload.", cleanup.error);
      }
      setError(e instanceof Error ? e.message : "Artwork could not be shared. Please try again.");
    } finally { setUploading(false); }
  }
  async function signedUrl(path: string) {
    // Always sign again so an expired preview can be reopened.
    const { data, error } = await supabase.storage.from("project-deliveries").createSignedUrl(path, PRIVATE_LINK_TTL_SECONDS);
    if (error || !data?.signedUrl) { setError("This artwork preview is temporarily unavailable."); return; }
    setUrls(current => ({ ...current, [path]: data.signedUrl }));
  }
  const rows = query.data ?? [];
  const imageVersions = rows.filter(row => /\.(jpg|jpeg|png|webp)$/i.test(row.file_name));
  const latestImage = imageVersions[0];
  const previousImage = imageVersions[1];
  return <section className="mt-4 rounded-2xl border border-line bg-card p-5 sm:p-6">
    <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-xl">{reviewTitle}</h2><p className="mt-1 text-xs text-muted-foreground">{reviewHint} {studio ? "Share numbered versions and collect a recorded client decision." : "Your feedback is saved against the exact version you review."}</p></div><FileImage className="h-5 w-5 text-muted-foreground" /></div>
    {query.isLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading artwork…</p> : query.isError ? <p role="alert" className="mt-4 text-sm text-destructive">Artwork reviews could not be loaded.</p> : rows.length === 0 ? <p className="mt-4 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">{studio ? "No artwork versions shared yet." : "The studio has not shared artwork for approval yet."}</p> : <div className="mt-4 space-y-3">{rows.map(row => {
      const isVideo = /\.(mp4|webm)$/i.test(row.file_name);
      const isImage = /\.(jpg|jpeg|png|webp)$/i.test(row.file_name);
      const points = (feedbackQuery.data ?? []).filter(item => item.review_id === row.id);
      const annotation = annotations[row.id];
      return <article key={row.id} className="rounded-xl border border-line bg-background p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">Version {row.version}</p><p className="mt-0.5 break-all text-xs text-muted-foreground">{row.file_name}</p></div><span className={`rounded-full px-3 py-1 text-xs font-medium ${row.status === "approved" ? "bg-emerald-500/10 text-emerald-700" : row.status === "changes_requested" ? "bg-amber-500/10 text-amber-700" : "bg-muted text-foreground"}`}>{statusText[row.status]}</span></div>
        <div className="mt-3 flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={() => void signedUrl(row.file_path)}>Preview / open file</Button>{urls[row.file_path] && <a className="inline-flex min-h-9 items-center gap-2 rounded-md border border-line px-3 text-sm font-medium" href={urls[row.file_path]} target="_blank" rel="noreferrer"><Download className="h-4 w-4" />Open securely</a>}</div>
        {urls[row.file_path] && isVideo && <div className="mt-3 overflow-hidden rounded-xl bg-black"><video ref={element => { videoRefs.current[row.id] = element; }} src={urls[row.file_path]} controls playsInline preload="metadata" className="max-h-[460px] w-full" aria-label={`Preview video version ${row.version}`} /><div className="flex items-center justify-between gap-2 bg-muted/40 p-2"><span className="text-xs text-muted-foreground">Pause at the frame you want to discuss.</span>{!studio && row.status === "pending" && <Button type="button" size="sm" variant="outline" onClick={() => setTimestamps(current => ({ ...current, [row.id]: Math.floor(videoRefs.current[row.id]?.currentTime ?? 0) }))}><Clock3 className="mr-1 h-3.5 w-3.5"/>Pin note at current time</Button>}</div></div>}
        {urls[row.file_path] && !isVideo && isImage && <div className="relative mt-3 overflow-hidden rounded-xl border border-line bg-muted/20"><img src={urls[row.file_path]} alt={`Proof version ${row.version}`} className={`block max-h-[520px] w-full object-contain ${!studio && row.status === "pending" ? "cursor-crosshair" : ""}`} onClick={event => { if (studio || row.status !== "pending") return; const rect = event.currentTarget.getBoundingClientRect(); setAnnotations(current => ({ ...current, [row.id]: { x: Math.max(0,Math.min(100,((event.clientX-rect.left)/rect.width)*100)), y: Math.max(0,Math.min(100,((event.clientY-rect.top)/rect.height)*100)) } })); }} />{points.filter(point => point.x_percent !== null && point.y_percent !== null).map((point,index) => <span key={point.id} title={point.body} className="absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-black text-[10px] font-bold text-white shadow" style={{ left: `${point.x_percent}%`, top: `${point.y_percent}%` }}>{index+1}</span>)}{annotation && <span className="pointer-events-none absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-violet-600 text-xs font-bold text-white shadow" style={{left:`${annotation.x}%`,top:`${annotation.y}%`}}>+</span>}</div>}
        {row.client_comment && <p className="mt-3 rounded-lg bg-muted/50 p-3 text-sm"><span className="font-medium">Decision note: </span>{row.client_comment}</p>}
        {points.length > 0 && <div className="mt-3 space-y-2"><p className="text-xs font-semibold">Version feedback · {points.length}</p>{points.map((point,index) => <div key={point.id} className="rounded-lg bg-muted/40 p-3"><div className="flex items-center gap-2 text-[10px] text-muted-foreground">{point.timestamp_seconds !== null ? <><Clock3 className="h-3 w-3"/>{formatTime(point.timestamp_seconds)}</> : point.x_percent !== null ? <><MapPin className="h-3 w-3"/>Pinned note {index+1}</> : "General note"}<span className="ml-auto">{new Date(point.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})}</span></div><p className="mt-1 whitespace-pre-wrap text-sm">{point.body}</p></div>)}</div>}
        {!studio && row.status === "pending" && <div className="mt-4 space-y-3"><div className="rounded-xl border border-line p-3"><label className="text-xs font-semibold">{reviewType === "motion" ? "Timestamped feedback" : "Pinned proof feedback"}</label>{annotation && <p className="mt-1 text-xs text-muted-foreground">Pin selected at {Math.round(annotation.x)}%, {Math.round(annotation.y)}% of the proof.</p>}{timestamps[row.id] !== undefined && <p className="mt-1 text-xs text-muted-foreground">Timestamp selected: {formatTime(timestamps[row.id] ?? 0)}</p>}<Textarea className="mt-2" value={feedbackDrafts[row.id] ?? ""} onChange={event => setFeedbackDrafts(current => ({...current,[row.id]:event.target.value}))} maxLength={1200} rows={2} placeholder={reviewType === "motion" ? "Describe what should change at this moment…" : "Describe the exact change needed at this point…"} /><div className="mt-2 flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" disabled={feedbackMutation.isPending || !(feedbackDrafts[row.id] ?? "").trim() || (reviewType === "design" && isImage && !annotation)} onClick={() => feedbackMutation.mutate({ reviewId: row.id, body: (feedbackDrafts[row.id] ?? "").trim(), timestampSeconds: timestamps[row.id] ?? null, x: annotation?.x ?? null, y: annotation?.y ?? null })}>{feedbackMutation.isPending ? "Saving note…" : "Add feedback note"}</Button>{annotation && <Button type="button" size="sm" variant="ghost" onClick={() => setAnnotations(current => {const next={...current};delete next[row.id];return next;})}>Clear pin</Button>}</div><p className="mt-1 text-[10px] text-muted-foreground">{reviewType === "design" ? "Tap the image to place a pin, then add your note." : "Pause the video and pin a note to its current timestamp."}</p></div><Textarea value={comment} onChange={event => setComment(event.target.value)} maxLength={2000} rows={3} placeholder="Overall approval note or summary of requested changes…" /><div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="brand" disabled={responseMutation.isPending} onClick={() => { setError(""); responseMutation.mutate({ id: row.id, status: "approved", comment }); }}><Check className="h-4 w-4" />Approve version</Button><Button type="button" size="sm" variant="outline" disabled={responseMutation.isPending || !comment.trim()} onClick={() => { setError(""); responseMutation.mutate({ id: row.id, status: "changes_requested", comment }); }}><MessageSquare className="h-4 w-4" />Request changes</Button></div><p className="text-xs text-muted-foreground">Approval is recorded against this version. Send any detailed notes above before requesting changes.</p></div>}
        <p className="mt-3 text-[11px] text-muted-foreground">Shared {new Date(row.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})}{row.reviewed_at ? ` · Responded ${new Date(row.reviewed_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})}` : ""}</p>
      </article>;
    })}</div>}
    {latestImage && previousImage && <div className="mt-5 rounded-xl border border-line p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">Before / after comparison</p><p className="mt-1 text-xs text-muted-foreground">Compare the latest proof with the previous image version.</p></div><Button type="button" size="sm" variant="outline" onClick={() => { setCompareOpen(value => !value); void signedUrl(latestImage.file_path); void signedUrl(previousImage.file_path); }}>{compareOpen ? "Hide comparison" : "Compare versions"}</Button></div>{compareOpen && urls[latestImage.file_path] && urls[previousImage.file_path] && <div className="mt-3"><div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-line bg-muted/30"><img src={urls[previousImage.file_path]} alt={`Previous proof version ${previousImage.version}`} className="absolute inset-0 h-full w-full object-contain"/><img src={urls[latestImage.file_path]} alt={`Latest proof version ${latestImage.version}`} className="absolute inset-0 h-full w-full object-contain" style={{clipPath:`inset(0 ${100-compareValue}% 0 0)`}}/><span className="absolute bottom-2 left-2 rounded-md bg-black/75 px-2 py-1 text-[10px] font-semibold text-white">Latest · V{latestImage.version}</span><span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-1 text-[10px] font-semibold text-white">Previous · V{previousImage.version}</span><span className="pointer-events-none absolute bottom-0 top-0 w-px bg-white shadow" style={{left:`${compareValue}%`}}/></div><label className="mt-3 block text-xs font-medium">Reveal latest version <input type="range" min="0" max="100" value={compareValue} onChange={event=>setCompareValue(Number(event.target.value))} className="mt-2 w-full accent-foreground"/></label></div>}</div>}
    {studio && <div className="mt-5 border-t border-line pt-4"><label htmlFor={`artwork-upload-${projectId}`} className="mb-2 flex items-center gap-2 text-sm font-semibold"><Upload className="h-4 w-4" />{reviewType === "motion" ? "Share a new edit version" : reviewType === "design" ? "Share a new design version" : "Share a new artwork version"}</label><input id={`artwork-upload-${projectId}`} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.mp4,.webm,application/pdf,image/jpeg,image/png,image/webp,video/mp4,video/webm" disabled={uploading} onChange={event => { const file = event.target.files?.[0]; if (file) void uploadArtwork(file); event.target.value = ""; }} className="block w-full rounded-xl border border-line bg-background p-3 text-sm" /><p className="mt-2 text-xs text-muted-foreground">PDF, JPG, PNG, WebP, MP4 or WebM · up to 20 MB. Each upload becomes a new version; older decisions and feedback remain in the history.</p></div>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
    {responseMutation.isSuccess && <p role="status" className="mt-3 text-sm text-muted-foreground">Your version response has been recorded and sent to the studio workspace.</p>}
  </section>;
}
