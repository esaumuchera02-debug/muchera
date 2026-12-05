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
import { ArrowLeft, Check, Download, MessageCircle, RefreshCw, Save, Upload, FileText, Clock3 } from "lucide-react";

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
  return <main className="container-x py-6 sm:py-10">
    <Button asChild variant="ghost" className="mb-5 -ml-2"><Link to={studio ? "/admin" : "/projects"}><ArrowLeft className="h-4 w-4" />{studio ? "Studio workspace" : "My projects"}</Link></Button>
    <header className="rounded-[2rem] border border-line bg-card p-5 sm:p-8">
      <div className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">PROJECT WORKSPACE</p><div className="mt-3 inline-flex rounded-full bg-paper-2 px-3 py-1 text-xs font-semibold">{statusLabel(project.status)}</div><h1 className="mt-3 break-words font-display text-3xl sm:text-4xl">{project.title}</h1><p className="mt-2 text-sm text-muted-foreground">{serviceCatalog.find(s => s.slug === project.service_slug)?.name ?? "Studio project"}</p><p className="mt-3 text-xs text-muted-foreground">Submitted {new Date(project.created_at).toLocaleDateString("en-KE")} <span className="px-1">·</span> Ref. {project.id.slice(0, 8)}</p></div><Button variant="outline" size="icon" className="shrink-0 rounded-xl" title="Refresh progress" aria-label="Refresh progress" onClick={() => qc.invalidateQueries({ queryKey: ["project", id] })}><RefreshCw className={isFetching ? "motion-safe:animate-spin" : ""} /></Button></div>
      <div className="mt-7 border-t border-line pt-6"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-sm font-semibold">Project progress</h2><span className="text-xs text-muted-foreground">{currentStep >= 0 ? `Step ${currentStep + 1} of ${projectStatuses.length}` : "Status update"}</span></div><ol aria-label="Project progress" className="grid grid-cols-1 gap-3 sm:grid-cols-5">{projectStatuses.map((step, index) => <li key={step} aria-current={index === currentStep ? "step" : undefined} className="flex items-center gap-3 sm:flex-col sm:items-start"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-semibold ${index <= currentStep ? "border-foreground bg-foreground text-background" : "border-line bg-background text-muted-foreground"}`}>{index < currentStep ? <Check className="h-4 w-4" /> : index + 1}</span><span className={`text-sm ${index === currentStep ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{statusLabel(step)}</span></li>)}</ol></div>
    </header>

    <section aria-label="Payment arrangement" className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-line bg-card p-5"><p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Payment preference</p><p className="mt-2 font-display text-xl">{paymentPreferenceLabel(project.payment_preference)}</p></div><div className="rounded-2xl border border-line bg-card p-5"><p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Payment stage</p><p className="mt-2 font-display text-xl">{paymentStageLabel(project.payment_stage)}</p></div><p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">Payment stages are recorded by the studio and are not automatic payment confirmations. External platform payments remain subject to that platform's own records and terms.</p></section>

    <div className="mt-8 grid items-start gap-4 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-4">
        <section className="rounded-2xl border border-line bg-card p-5 sm:p-6"><div className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" /><h2 className="font-display text-xl">Project brief</h2></div><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">{project.description}</p><div className="mt-5 border-t border-line pt-4 text-xs text-muted-foreground">Submitted by <strong className="font-medium text-foreground">{project.contact_name}</strong> · {project.contact_email}</div></section>
        <section className="rounded-2xl border border-line bg-card p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><div><h2 className="font-display text-xl">Delivery files</h2><p className="mt-1 text-xs text-muted-foreground">Final work shared by the studio appears here.</p></div><span className="rounded-full bg-paper-2 px-3 py-1 text-xs">{visibleFiles.length} files</span></div>{visibleFiles.length ? <div className="mt-5 grid gap-2">{visibleFiles.map(file => <Button key={file.path} variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal break-all text-left" onClick={() => { setError(""); downloadDelivery(file.path, file.name).catch(() => setError("The file could not be downloaded. Please try again.")); }}><Download className="h-4 w-4 shrink-0" />{file.name}</Button>)}</div> : <div className="mt-5 rounded-xl bg-paper-2/60 p-5 text-center"><FileText className="mx-auto h-6 w-6 text-muted-foreground" /><p className="mt-2 text-sm font-medium">{project.status === "delivered" ? "Delivery confirmation" : "No files shared yet"}</p><p className="mt-1 text-xs text-muted-foreground">{project.status === "delivered" ? project.progress_note : "Your files will appear here when the studio shares them."}</p></div>}<Button asChild variant="brand-outline" size="pill" className="mt-5"><a href={`${contact.whatsapp}?text=${encodeURIComponent(`Hello Muchera, I have a question about project ${project.id}: ${project.title}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Contact the studio</a></Button></section>
      </div>
      <section className="rounded-2xl border border-line bg-card p-5 sm:p-6"><div className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-muted-foreground" /><h2 className="font-display text-xl">Project timeline</h2></div>{project.updates.length ? <ol className="mt-5 space-y-5">{project.updates.map(update => <li key={update.id} className="relative border-l border-line pl-5 last:border-transparent"><span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-foreground ring-4 ring-card" /><p className="text-sm font-semibold">{statusLabel(update.status)}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(update.created_at).toLocaleString("en-KE")}</p>{update.note && <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{update.note}</p>}</li>)}</ol> : <p className="mt-5 rounded-xl bg-paper-2/60 p-4 text-sm text-muted-foreground">Updates from the studio will appear here.</p>}</section>
    </div>

    {studio && <section className="mt-8 rounded-2xl border border-line bg-card p-5 sm:p-7"><div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">STUDIO CONTROLS</p><h2 className="mt-2 font-display text-2xl">Post a project update</h2><p className="mt-1 text-sm text-muted-foreground">Update progress, record the agreed payment stage and share delivery files with the client.</p></div><form className="mt-6 grid max-w-3xl gap-5 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); setError(""); const parsed = projectUpdateInput.safeParse({ id, status, progress_note: note, delivery_files: files, payment_stage: paymentStage }); if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the update."); return; } mutation.mutate({ data: parsed.data }); }}>
      <div className="space-y-2"><Label htmlFor="project-status">Progress</Label><select id="project-status" className="h-11 w-full rounded-xl border border-line bg-background px-3 text-sm" value={status} onChange={e => setStatus(e.target.value)}>{projectStatuses.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="project-payment-stage">Payment stage</Label><select id="project-payment-stage" className="h-11 w-full rounded-xl border border-line bg-background px-3 text-sm" value={paymentStage} onChange={e => { const parsed = paymentStageSchema.safeParse(e.target.value); if (parsed.success) setPaymentStage(parsed.data); }}>{paymentStages.map(stage => <option key={stage} value={stage}>{paymentStageLabels[stage]}</option>)}</select><p className="text-xs text-muted-foreground">This records agreed payment progress; it does not confirm or process a transaction.</p></div>
      <div className="space-y-2 sm:col-span-2"><Label htmlFor="project-note">Client-visible update</Label><Textarea id="project-note" value={note} onChange={e => setNote(e.target.value)} maxLength={3000} rows={4} placeholder="Write a clear update for the client…" /></div>
      <div className="space-y-2 sm:col-span-2"><Label htmlFor="delivery-upload" className="flex items-center gap-2"><Upload className="h-4 w-4" />Add delivery file</Label><input id="delivery-upload" type="file" disabled={uploading || mutation.isPending} accept=".pdf,.jpg,.jpeg,.png,.webp,.zip,.mp4" className="block w-full rounded-xl border border-line bg-background p-3 text-sm" onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ""; }} /><p className="text-xs text-muted-foreground">PDF, images, ZIP or MP4 · 20 MB each · 10 files maximum. Save the update to share files with the client.</p></div>
      {files.map(file => <p key={file.path} className="break-all text-xs text-muted-foreground sm:col-span-2">{file.name}</p>)}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Button type="submit" variant="brand" disabled={uploading || mutation.isPending}><Save className="h-4 w-4" />{uploading ? "Uploading…" : mutation.isPending ? "Saving…" : "Save project update"}</Button>{mutation.isSuccess && <p role="status" className="text-sm text-muted-foreground">{mutation.data.emailStatus === "sent" ? "Project update saved and email sent to the client." : mutation.data.emailStatus === "suppressed" ? "Project update saved. This client cannot receive app emails." : mutation.data.emailStatus === "failed" ? "Project update saved, but the email could not be sent. Do not repost the update; contact the client directly." : "Project update saved."}</p>}</div>
    </form></section>}
    {(error || mutation.isError) && <p role="alert" className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error || "The project update could not be saved. Please try again."}</p>}
  </main>;
}
