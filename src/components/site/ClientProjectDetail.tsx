import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { projectQuery, studioAccessQuery, projectStatuses, projectUpdateInput, statusLabel, deliveryFiles, downloadDelivery } from "@/lib/projects";
import { updateProject } from "@/lib/projects.functions";
import { serviceCatalog } from "@/lib/service-catalog";
import { contact } from "@/lib/site";
import { paymentPreferenceLabel, paymentStageLabel, paymentStageLabels, paymentStages, paymentStageSchema, type PaymentStage } from "@/lib/creative-payments";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Check, Download, MessageCircle, RefreshCw, Save, Upload } from "lucide-react";

export function ClientProjectDetail({ id }: { id: string }) {
  const { data: project, isFetching } = useSuspenseQuery(projectQuery(id));
  const { data: studio } = useSuspenseQuery(studioAccessQuery);
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const [status, setStatus] = useState(project.status);
  const [note, setNote] = useState(project.progress_note);
  const [files, setFiles] = useState(deliveryFiles(project.delivery_files));
  const [paymentStage, setPaymentStage] = useState<PaymentStage>(() => { const parsed = paymentStageSchema.safeParse(project.payment_stage); return parsed.success ? parsed.data : "not_agreed"; });
  const [uploading, setUploading] = useState(false);
  const save = useServerFn(updateProject);
  const mutation = useMutation({ mutationFn: save, onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["project", id] }); await qc.invalidateQueries({ queryKey: ["projects"] }); } });
  const visibleFiles = deliveryFiles(project.delivery_files);
  const currentStep = projectStatuses.findIndex(s => s === project.status);
  async function upload(file: File) {
    setError("");
    const ext = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/zip": "zip", "video/mp4": "mp4" }[file.type];
    if (!ext || file.size > 20 * 1024 * 1024 || file.size === 0 || file.name.length > 180 || files.length >= 10) { setError("Choose a PDF, JPG, PNG, WebP, ZIP or MP4 up to 20 MB. Maximum 10 files."); return; }
    setUploading(true);
    try {
      const path = `${id}/${crypto.randomUUID()}.${ext}`;
      const result = await supabase.storage.from("project-deliveries").upload(path, file, { contentType: file.type, upsert: false });
      if (result.error) throw result.error;
      setFiles(prev => [...prev, { path, name: file.name }]);
    } catch { setError("The delivery file could not be uploaded. Please try again."); }
    finally { setUploading(false); }
  }
  return <section className="container-x py-10 sm:py-16">
    <Button asChild variant="ghost" className="mb-6 px-0"><Link to={studio ? "/admin" : "/projects"}><ArrowLeft />{studio ? "Back to studio" : "My projects"}</Link></Button>
    <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-service-accent">{statusLabel(project.status)}</p><h1 className="mt-3 break-words font-display text-3xl sm:text-5xl">{project.title}</h1><p className="mt-4 text-muted-foreground">{serviceCatalog.find(s => s.slug === project.service_slug)?.name ?? "Studio project"}</p><p className="mt-2 text-xs text-muted-foreground">Submitted {new Date(project.created_at).toLocaleDateString("en-KE")} · Reference {project.id.slice(0, 8)}</p></div><Button variant="outline" size="icon" title="Refresh progress" aria-label="Refresh progress" onClick={() => qc.invalidateQueries({ queryKey: ["project", id] })}><RefreshCw className={isFetching ? "motion-safe:animate-spin" : ""} /></Button></div>
    <ol aria-label="Project progress" className="mt-10 grid gap-3 border-y border-line py-6 sm:grid-cols-5">{projectStatuses.map((step, index) => <li key={step} aria-current={index === currentStep ? "step" : undefined} className="flex items-center gap-3 sm:flex-col sm:items-start"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border ${index <= currentStep ? "border-service-accent bg-service-tint text-service-accent" : "border-line text-muted-foreground"}`}>{index < currentStep ? <Check className="h-4 w-4" /> : index + 1}</span><span className={`text-sm ${index === currentStep ? "font-semibold" : "text-muted-foreground"}`}>{statusLabel(step)}</span></li>)}</ol>
    <section aria-label="Payment arrangement" className="mt-8 grid gap-4 rounded-xl border border-line bg-card p-5 sm:grid-cols-2"><div><p className="text-xs text-muted-foreground">Payment preference</p><p className="mt-1 text-sm font-semibold">{paymentPreferenceLabel(project.payment_preference)}</p></div><div><p className="text-xs text-muted-foreground">Payment stage</p><p className="mt-1 text-sm font-semibold">{paymentStageLabel(project.payment_stage)}</p></div><p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">Payment stages are recorded by the studio and are not automatic payment confirmations. External platform payments remain subject to that platform's own records and terms.</p></section>
    <div className="mt-10 grid gap-10 lg:grid-cols-[1.2fr_1fr]"><div><h2 className="font-display text-2xl">Project brief</h2><p className="mt-5 whitespace-pre-wrap break-words text-sm leading-relaxed">{project.description}</p><p className="mt-6 break-words text-xs text-muted-foreground">Submitted by {project.contact_name} · {project.contact_email}</p>
      <section className="mt-10 border-t border-line pt-6"><h2 className="font-display text-2xl">Delivery</h2>{visibleFiles.length ? <div className="mt-4 space-y-2">{visibleFiles.map(file => <Button key={file.path} variant="outline" className="h-auto min-h-11 max-w-full whitespace-normal break-all text-left" onClick={() => { setError(""); downloadDelivery(file.path, file.name).catch(() => setError("The file could not be downloaded. Please try again.")); }}><Download />{file.name}</Button>)}</div> : <p className="mt-4 text-sm text-muted-foreground">{project.status === "delivered" ? project.progress_note : "Delivery files will appear here when shared by the studio."}</p>}</section>
      <Button asChild variant="brand-outline" size="pill" className="mt-6"><a href={`${contact.whatsapp}?text=${encodeURIComponent(`Hello Muchera, I have a question about project ${project.id}: ${project.title}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle />Contact the studio</a></Button>
    </div><div><h2 className="font-display text-2xl">Progress updates</h2><ol className="mt-5 space-y-6">{project.updates.map(update => <li key={update.id} className="border-l-2 border-line pl-4"><p className="text-sm font-semibold">{statusLabel(update.status)}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(update.created_at).toLocaleString("en-KE")}</p>{update.note && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{update.note}</p>}</li>)}</ol></div></div>
    {studio && <section className="mt-12 border-t border-line pt-8"><h2 className="font-display text-2xl">Studio update</h2><form className="mt-6 max-w-2xl space-y-5" onSubmit={e => { e.preventDefault(); setError(""); const parsed = projectUpdateInput.safeParse({ id, status, progress_note: note, delivery_files: files, payment_stage: paymentStage }); if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the update."); return; } mutation.mutate({ data: parsed.data }); }}>
      <div className="space-y-2"><Label htmlFor="project-status">Progress</Label><select id="project-status" className="h-10 w-full rounded-md border border-line bg-background px-3 text-sm" value={status} onChange={e => setStatus(e.target.value)}>{projectStatuses.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="project-payment-stage">Payment stage</Label><select id="project-payment-stage" className="h-10 w-full rounded-md border border-line bg-background px-3 text-sm" value={paymentStage} onChange={e => { const parsed = paymentStageSchema.safeParse(e.target.value); if (parsed.success) setPaymentStage(parsed.data); }}>{paymentStages.map(stage => <option key={stage} value={stage}>{paymentStageLabels[stage]}</option>)}</select><p className="text-xs text-muted-foreground">This records the agreed payment progress; it does not confirm or process a transaction.</p></div>
      <div className="space-y-2"><Label htmlFor="project-note">Client-visible update</Label><Textarea id="project-note" value={note} onChange={e => setNote(e.target.value)} maxLength={3000} rows={4} /></div>
      <div className="space-y-2"><Label htmlFor="delivery-upload" className="flex items-center gap-2"><Upload className="h-4 w-4" />Delivery file</Label><input id="delivery-upload" type="file" disabled={uploading || mutation.isPending} accept=".pdf,.jpg,.jpeg,.png,.webp,.zip,.mp4" className="block w-full text-sm" onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ""; }} /><p className="text-xs text-muted-foreground">PDF, images, ZIP or MP4 · 20 MB each · 10 files maximum. Save the update to share files with the client.</p></div>
      {files.map(file => <p key={file.path} className="break-all text-sm">{file.name}</p>)}
      <Button type="submit" variant="brand" disabled={uploading || mutation.isPending}><Save />{uploading ? "Uploading…" : mutation.isPending ? "Saving…" : "Save project update"}</Button>
      {mutation.isSuccess && <p role="status" className="text-sm">Project update saved.</p>}
    </form></section>}
    {(error || mutation.isError) && <p role="alert" className="mt-5 text-sm text-destructive">{error || "The project update could not be saved. Please try again."}</p>}
  </section>;
}