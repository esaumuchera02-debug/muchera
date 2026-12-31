import { PRIVATE_LINK_REFRESH_MS, PRIVATE_LINK_TTL_SECONDS } from "@/lib/private-links";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, ArrowDown, Eye, EyeOff, Film, ImagePlus, Pencil, Plus, Save, Trash2, UploadCloud, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type PortfolioRecord = {
  id: string; slug: string; title: string; category: "Client Work" | "Personal Projects";
  image_preview_url?: string | null;
  description: string; overview: string; image_url: string | null; video_url: string | null;
  alt: string; period: string | null; earnings: string | null; rating: number | null;
  review: string | null; freelancer_response: string | null; is_featured: boolean;
  is_published: boolean; sort_order: number; created_at: string;
};
const db = supabase as unknown as { from: (table: string) => any; storage: typeof supabase.storage };
const emptyForm = { title: "", category: "Client Work" as PortfolioRecord["category"], description: "", overview: "", alt: "", period: "", earnings: "", rating: "", review: "", freelancer_response: "", is_featured: false, is_published: false };
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function createVideoThumbnail(file: File): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;

  return new Promise((resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => fail(new Error("Video thumbnail generation timed out.")), 15_000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(objectUrl);
    };
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };

    const captureFrame = () => {
      if (settled) return;
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        fail(new Error("Could not prepare the video thumbnail."));
        return;
      }
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => {
        if (!blob) {
          fail(new Error("Could not export the video thumbnail."));
          return;
        }
        settled = true;
        cleanup();
        resolve(new File([blob], "video-thumbnail.jpg", { type: "image/jpeg", lastModified: Date.now() }));
      }, "image/jpeg", 0.9);
    };

    video.onerror = () => fail(new Error("This video could not be decoded in the browser."));
    video.onloadedmetadata = () => {
      if (!video.videoWidth || !video.videoHeight) {
        fail(new Error("The video does not contain a readable frame."));
        return;
      }
      const frameTime = Math.min(1, Math.max(0, video.duration * 0.1));
      if (frameTime <= 0.05) video.onloadeddata = captureFrame;
      else video.currentTime = frameTime;
    };
    video.onseeked = captureFrame;

    video.src = objectUrl;
    video.load();
  });
}

export function AdminPortfolioManager() {
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverSource, setCoverSource] = useState<"manual" | "auto" | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailGenerating, setThumbnailGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const projects = useQuery({
    queryKey: ["admin-portfolio-projects"],
    refetchInterval: PRIVATE_LINK_REFRESH_MS,
    queryFn: async () => {
      const { data, error } = await db.from("portfolio_projects").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false });
      if (error) throw error;
      return await Promise.all(((data ?? []) as PortfolioRecord[]).map(async item => {
        const image_preview_url = item.image_url
          ? (await db.storage.from("portfolio-media").createSignedUrl(item.image_url, PRIVATE_LINK_TTL_SECONDS)).data?.signedUrl ?? null
          : null;
        return { ...item, image_preview_url };
      }));
    },
  });
  const publishedCount = useMemo(() => (projects.data ?? []).filter(item => item.is_published).length, [projects.data]);
  function startNew() { setEditingId(null); setForm(emptyForm); setCoverFile(null); setCoverSource(null); setVideoFile(null); setThumbnailGenerating(false); setShowEditor(true); }
  function startEdit(item: PortfolioRecord) {
    setEditingId(item.id);
    setForm({ title: item.title, category: item.category, description: item.description, overview: item.overview, alt: item.alt, period: item.period ?? "", earnings: item.earnings ?? "", rating: item.rating == null ? "" : String(item.rating), review: item.review ?? "", freelancer_response: item.freelancer_response ?? "", is_featured: item.is_featured, is_published: item.is_published });
    setCoverFile(null); setCoverSource(null); setVideoFile(null); setThumbnailGenerating(false); setShowEditor(true);
  }
  async function handleVideoChange(file: File | null) {
    setVideoFile(file);
    if (!file) {
      if (coverSource === "auto") { setCoverFile(null); setCoverSource(null); }
      return;
    }
    if (coverSource === "manual") return;
    setThumbnailGenerating(true);
    try {
      const thumbnail = await createVideoThumbnail(file);
      setCoverFile(thumbnail);
      setCoverSource("auto");
      toast.success("A cover image was generated from your video. You can still replace it manually.");
    } catch {
      toast.error("Could not generate a cover from this video. Please upload a cover image manually.");
    } finally {
      setThumbnailGenerating(false);
    }
  }
  async function upload(file: File, kind: "cover" | "video", slug: string) {
    const extension = file.name.split(".").pop()?.toLowerCase() || (kind === "video" ? "mp4" : "jpg");
    const path = `${slug}/${kind}-${crypto.randomUUID()}.${extension}`;
    const { error } = await db.storage.from("portfolio-media").upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type });
    if (error) throw error;
    return path;
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.title.trim().length < 3 || form.description.trim().length < 10) { toast.error("Add a title and a description of at least 10 characters."); return; }
    if (coverFile && !coverFile.type.startsWith("image/")) { toast.error("The cover must be an image."); return; }
    if (videoFile && !videoFile.type.startsWith("video/")) { toast.error("Choose a valid video file."); return; }
    if (coverFile && coverFile.size > 20 * 1024 * 1024) { toast.error("Cover images must be 20 MB or smaller."); return; }
    if (videoFile && videoFile.size > 500 * 1024 * 1024) { toast.error("Videos must be 500 MB or smaller."); return; }
    if (thumbnailGenerating) { toast.error("Wait for the video cover to finish generating."); return; }
    setSaving(true);
    try {
      const slug = slugify(form.title);
      if (!slug) throw new Error("Choose a valid project title.");
      const existing = (projects.data ?? []).find(item => item.id === editingId);
      const imageUrl = coverFile ? await upload(coverFile, "cover", slug) : existing?.image_url ?? null;
      const videoUrl = videoFile ? await upload(videoFile, "video", slug) : existing?.video_url ?? null;
      const payload = {
        slug, title: form.title.trim(), category: form.category, description: form.description.trim(),
        overview: form.overview.trim(), image_url: imageUrl, video_url: videoUrl, alt: form.alt.trim() || form.title.trim(),
        period: form.period.trim() || null, earnings: form.earnings.trim() || null,
        rating: form.rating ? Number(form.rating) : null, review: form.review.trim() || null,
        freelancer_response: form.freelancer_response.trim() || null, is_featured: form.is_featured,
        is_published: form.is_published, updated_at: new Date().toISOString(),
        sort_order: existing?.sort_order ?? (projects.data?.length ?? 0) * 10,
      };
      const result = editingId
        ? await db.from("portfolio_projects").update(payload).eq("id", editingId)
        : await db.from("portfolio_projects").insert(payload);
      if (result.error) throw result.error;
      await qc.invalidateQueries({ queryKey: ["admin-portfolio-projects"] });
      await qc.invalidateQueries({ queryKey: ["public-portfolio-projects"] });
      toast.success(editingId ? "Portfolio project updated." : "Portfolio project created.");
      setShowEditor(false); setEditingId(null); setForm(emptyForm); setCoverFile(null); setCoverSource(null); setVideoFile(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The portfolio project could not be saved.");
    } finally { setSaving(false); }
  }
  async function togglePublished(item: PortfolioRecord) {
    const { error } = await db.from("portfolio_projects").update({ is_published: !item.is_published, updated_at: new Date().toISOString() }).eq("id", item.id);
    if (error) { toast.error("Could not update publishing status."); return; }
    await qc.invalidateQueries({ queryKey: ["admin-portfolio-projects"] }); await qc.invalidateQueries({ queryKey: ["public-portfolio-projects"] });
    toast.success(item.is_published ? "Project unpublished." : "Project published.");
  }
  async function remove(item: PortfolioRecord) {
    if (!window.confirm(`Delete “${item.title}”? This removes the portfolio entry. Uploaded media may remain in storage for review.`)) return;
    const { error } = await db.from("portfolio_projects").delete().eq("id", item.id);
    if (error) { toast.error("Could not delete this project."); return; }
    await qc.invalidateQueries({ queryKey: ["admin-portfolio-projects"] }); await qc.invalidateQueries({ queryKey: ["public-portfolio-projects"] });
    toast.success("Portfolio entry deleted.");
  }
  async function move(item: PortfolioRecord, direction: -1 | 1) {
    const ordered = [...(projects.data ?? [])].sort((a,b) => a.sort_order - b.sort_order);
    const index = ordered.findIndex(row => row.id === item.id); const other = ordered[index + direction];
    if (!other) return;
    const first = await db.from("portfolio_projects").update({ sort_order: other.sort_order }).eq("id", item.id);
    const second = await db.from("portfolio_projects").update({ sort_order: item.sort_order }).eq("id", other.id);
    if (first.error || second.error) { toast.error("Could not reorder projects."); return; }
    await qc.invalidateQueries({ queryKey: ["admin-portfolio-projects"] }); await qc.invalidateQueries({ queryKey: ["public-portfolio-projects"] });
  }
  const rows = [...(projects.data ?? [])].sort((a,b) => a.sort_order - b.sort_order);
  return <section className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">CONTENT / PORTFOLIO</p><h2 className="mt-1 font-display text-3xl">Portfolio manager</h2><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Upload project covers and videos, edit details, manage client feedback and control what appears publicly.</p></div><Button onClick={startNew}><Plus className="mr-2 h-4 w-4" />Add project</Button></div>
    <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border bg-card p-5"><p className="text-xs text-muted-foreground">All projects</p><p className="mt-2 font-display text-3xl">{rows.length}</p></div><div className="rounded-2xl border bg-card p-5"><p className="text-xs text-muted-foreground">Published</p><p className="mt-2 font-display text-3xl">{publishedCount}</p></div><div className="rounded-2xl border bg-card p-5"><p className="text-xs text-muted-foreground">Drafts</p><p className="mt-2 font-display text-3xl">{rows.length - publishedCount}</p></div></div>
    {showEditor && <form onSubmit={save} className="space-y-5 rounded-2xl border bg-card p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3"><div><h3 className="font-display text-xl">{editingId ? "Edit project" : "New project"}</h3><p className="text-sm text-muted-foreground">Changes are saved to the portfolio database.</p></div><Button type="button" variant="ghost" size="icon" onClick={() => setShowEditor(false)} aria-label="Close editor"><X className="h-4 w-4" /></Button></div>
      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="portfolio-title">Project title</Label><Input id="portfolio-title" value={form.title} onChange={e => setForm(v => ({...v,title:e.target.value}))} required minLength={3} /></div><div className="space-y-2"><Label htmlFor="portfolio-category">Category</Label><select id="portfolio-category" className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={form.category} onChange={e => setForm(v => ({...v,category:e.target.value as PortfolioRecord["category"]}))}><option>Client Work</option><option>Personal Projects</option></select></div></div>
      <div className="space-y-2"><Label htmlFor="portfolio-description">Short description</Label><Textarea id="portfolio-description" value={form.description} onChange={e => setForm(v => ({...v,description:e.target.value}))} minLength={10} required /></div>
      <div className="space-y-2"><Label htmlFor="portfolio-overview">Project overview</Label><Textarea id="portfolio-overview" value={form.overview} onChange={e => setForm(v => ({...v,overview:e.target.value}))} rows={4} /></div>
      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="portfolio-cover">Cover image (max 20 MB)</Label><Input id="portfolio-cover" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e => { const file = e.target.files?.[0] ?? null; setCoverFile(file); setCoverSource(file ? "manual" : null); }} />{coverFile && <p className="text-xs text-muted-foreground">{coverFile.name}{coverSource === "auto" ? " · Generated from video" : " · Manual cover"}</p>}<p className="text-xs text-muted-foreground">A frame is generated from the video automatically. Upload an image here to override it.</p></div><div className="space-y-2"><Label htmlFor="portfolio-video">Project video (max 500 MB)</Label><Input id="portfolio-video" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e => void handleVideoChange(e.target.files?.[0] ?? null)} />{videoFile && <p className="text-xs text-muted-foreground">{videoFile.name} · {(videoFile.size/1024/1024).toFixed(1)} MB</p>}{thumbnailGenerating && <p role="status" className="text-xs text-muted-foreground">Generating cover from video…</p>}</div></div>
      <div className="space-y-2"><Label htmlFor="portfolio-alt">Cover image description (accessibility)</Label><Input id="portfolio-alt" value={form.alt} onChange={e => setForm(v => ({...v,alt:e.target.value}))} /></div>
      <div className="grid gap-4 sm:grid-cols-3"><div className="space-y-2"><Label htmlFor="portfolio-period">Project period</Label><Input id="portfolio-period" value={form.period} onChange={e => setForm(v => ({...v,period:e.target.value}))} placeholder="e.g. Aug 2025" /></div><div className="space-y-2"><Label htmlFor="portfolio-earnings">Contract value</Label><Input id="portfolio-earnings" value={form.earnings} onChange={e => setForm(v => ({...v,earnings:e.target.value}))} placeholder="Optional" /></div><div className="space-y-2"><Label htmlFor="portfolio-rating">Client rating (0–5)</Label><Input id="portfolio-rating" type="number" min="0" max="5" step="0.1" value={form.rating} onChange={e => setForm(v => ({...v,rating:e.target.value}))} /></div></div>
      <div className="space-y-2"><Label htmlFor="portfolio-review">Client review</Label><Textarea id="portfolio-review" value={form.review} onChange={e => setForm(v => ({...v,review:e.target.value}))} rows={3} /></div>
      <div className="space-y-2"><Label htmlFor="portfolio-response">Your response</Label><Textarea id="portfolio-response" value={form.freelancer_response} onChange={e => setForm(v => ({...v,freelancer_response:e.target.value}))} rows={2} /></div>
      <div className="flex flex-wrap gap-5"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_featured} onChange={e => setForm(v => ({...v,is_featured:e.target.checked}))} />Featured project</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_published} onChange={e => setForm(v => ({...v,is_published:e.target.checked}))} />Publish on website</label></div>
      <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" onClick={() => setShowEditor(false)}>Cancel</Button><Button type="submit" disabled={saving || thumbnailGenerating}>{saving ? <><UploadCloud className="mr-2 h-4 w-4 animate-pulse" />Uploading and saving…</> : <><Save className="mr-2 h-4 w-4" />Save project</>}</Button></div>
    </form>}
    {projects.isLoading ? <div className="rounded-2xl border p-10 text-center text-sm text-muted-foreground">Loading portfolio projects…</div> : projects.isError ? <div role="alert" className="rounded-2xl border border-destructive/30 p-5 text-sm text-destructive">Portfolio entries could not be loaded. Apply the portfolio manager database migration, then refresh.</div> : rows.length === 0 ? <div className="rounded-2xl border border-dashed p-10 text-center"><ImagePlus className="mx-auto h-8 w-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">Your portfolio library is ready</h3><p className="mt-1 text-sm text-muted-foreground">Add your first project, upload its media and publish it when ready.</p><Button className="mt-4" onClick={startNew}><Plus className="mr-2 h-4 w-4" />Create first project</Button></div> : <div className="grid gap-3">{rows.map((item,index) => <article key={item.id} className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center"><div className="grid h-24 w-full shrink-0 place-items-center overflow-hidden rounded-xl bg-muted sm:w-36">{item.image_url ? <img src={item.image_preview_url ?? undefined} alt={item.alt} className="h-full w-full object-cover" /> : item.video_url ? <Film className="h-8 w-8 text-muted-foreground" /> : <ImagePlus className="h-8 w-8 text-muted-foreground" />}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.title}</h3><span className="rounded-full bg-muted px-2 py-1 text-[10px] font-semibold">{item.category}</span><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${item.is_published ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{item.is_published ? "Published" : "Draft"}</span>{item.is_featured && <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold">Featured</span>}</div><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p><p className="mt-2 text-xs text-muted-foreground">{item.video_url ? "Video attached" : "No video"} · {item.review ? "Review included" : "No review"}</p></div><div className="flex flex-wrap items-center gap-1"><Button variant="ghost" size="icon" aria-label="Move project up" disabled={index===0} onClick={() => void move(item,-1)}><ArrowUp className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label="Move project down" disabled={index===rows.length-1} onClick={() => void move(item,1)}><ArrowDown className="h-4 w-4" /></Button><Button variant="outline" size="sm" onClick={() => startEdit(item)}><Pencil className="mr-1 h-3.5 w-3.5" />Edit</Button><Button variant="outline" size="icon" aria-label={item.is_published ? "Unpublish project" : "Publish project"} onClick={() => void togglePublished(item)}>{item.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</Button><Button variant="ghost" size="icon" aria-label="Delete project" onClick={() => void remove(item)}><Trash2 className="h-4 w-4 text-destructive" /></Button></div></article>)}</div>}
  </section>;
}
