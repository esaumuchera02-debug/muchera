import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { projectQuery, studioAccessQuery, projectStatuses, projectUpdateInput, statusLabel, deliveryFiles, downloadDelivery, projectDraftKey } from "@/lib/projects";
import { updateProject } from "@/lib/projects.functions";
import { ProjectQuotes } from "@/components/site/ProjectQuotes";
import { ProjectPayments } from "@/components/site/ProjectPayments";
import { ProjectArtworkReview } from "@/components/site/ProjectArtworkReview";
import { ProjectReview } from "@/components/site/ProjectReview";
import { ProjectMilestones } from "@/components/site/ProjectMilestones";
import { serviceCatalog } from "@/lib/service-catalog";
import { contact } from "@/lib/site";
import { studioProfileQuery } from "@/lib/studio-profile";
import { paymentPreferenceLabel, paymentStageLabel, paymentStageLabels, paymentStages, paymentStageSchema, type PaymentStage } from "@/lib/creative-payments";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Check, Download, MessageCircle, RefreshCw, Save, Upload, FileText, Clock3 } from "lucide-react";

export function ClientProjectDetail({ id }: { id: string }) {
  const { data: project, isFetching } = useSuspenseQuery(projectQuery(id));
  const navigate = useNavigate();
  const { data: studio } = useSuspenseQuery(studioAccessQuery);
  const quoteSummary = useQuery({
    queryKey: ["project-order-summary", id],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("project_quotes")
        .select("id,total_amount,payment_plan,delivery_date,status,created_at")
        .eq("project_id", id).in("status", ["sent", "accepted"])
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      return data as { id: string; total_amount: number; payment_plan: "50_50" | "full_upfront"; delivery_date: string | null; status: "sent" | "accepted" } | null;
    },
    refetchInterval: 15000,
  });
  const profile = useQuery(studioProfileQuery);
  const studioWhatsApp = profile.data?.whatsapp_number ? `https://wa.me/${profile.data.whatsapp_number.replace(/\D/g, "")}` : contact.whatsapp;
  const studioEmail = profile.data?.email ?? contact.email;
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const [status, setStatus] = useState(project.status);
  const [note, setNote] = useState(project.progress_note);
  const [files, setFiles] = useState(deliveryFiles(project.delivery_files));
  const [paymentStage, setPaymentStage] = useState<PaymentStage>(() => { const parsed = paymentStageSchema.safeParse(project.payment_stage); return parsed.success ? parsed.data : "not_agreed"; });
  const [uploading, setUploading] = useState(false);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<{ url: string; label: string } | null>(null);
  const save = useServerFn(updateProject);
  const mutation = useMutation({
    mutationFn: save,
    onMutate: async (variables) => {
      await qc.cancelQueries({ queryKey: ["project", id] });
      const previous = qc.getQueryData(projectQuery(id).queryKey);
      qc.setQueryData(projectQuery(id).queryKey, (current) =>
        current ? { ...current, ...variables, updated_at: new Date().toISOString() } : current,
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) qc.setQueryData(projectQuery(id).queryKey, context.previous);
    },
    onSettled: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["project", id] }),
        qc.invalidateQueries({ queryKey: ["projects"] }),
      ]);
    },
  });
  const visibleFiles = deliveryFiles(project.delivery_files);
  useEffect(() => {
    let active = true;
    const imageFiles = visibleFiles.filter(file => /\.(png|jpe?g|webp)$/i.test(file.name));
    if (!imageFiles.length) {
      setImageUrls({});
      return () => { active = false; };
    }
    // Supabase Storage supports signing multiple paths in one request.
    void supabase.storage.from("project-deliveries")
      .createSignedUrls(imageFiles.map(file => file.path), 3600)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setImageUrls({});
          return;
        }
        setImageUrls(Object.fromEntries((data ?? []).flatMap((entry, index) =>
          entry.signedUrl ? [[imageFiles[index]!.path, entry.signedUrl] as const] : [],
        )));
      });
    return () => { active = false; };
  }, [project.delivery_files]);
  const projectService = serviceCatalog.find(s => s.slug === project.service_slug);
  const isWebDevelopment = project.service_slug === "website-design-development";
  const reviewType = projectService?.department === "motion" ? "motion" : projectService?.department === "printing" ? "print" : "design";
  const reviewTitle = isWebDevelopment ? "Website build review" : reviewType === "motion" ? "Draft & edit review" : reviewType === "design" ? "Design & artwork review" : "Artwork approvals";
  const currentStep = projectStatuses.findIndex(s => s === project.status);
  const relativeTime = (value: string) => { const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000)); if (minutes < 1) return "Just now"; if (minutes < 60) return `${minutes} min ago`; const hours = Math.floor(minutes / 60); if (hours < 24) return `${hours} hr ago`; const days = Math.floor(hours / 24); return days < 7 ? `${days} days ago` : new Date(value).toLocaleDateString("en-KE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Africa/Nairobi" }); };
  const fullDate = (value: string) => new Date(value).toLocaleString("en-KE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" });
  useEffect(() => { if (!preview) return; const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setPreview(null); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [preview]);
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
  return <Dialog open onOpenChange={open => { if (!open) void navigate({ to: "/projects", search: { tab: "projects" } }); }}><DialogContent className="client-project-dialog max-h-[92vh] max-w-5xl overflow-y-auto p-0"><DialogTitle className="sr-only">Project: {project.title}</DialogTitle><DialogDescription className="sr-only">Project progress, brief, updates and delivered files.</DialogDescription><main className="container-x py-6 pb-28 sm:py-10">
    <Button asChild variant="ghost" className="mb-4 -ml-2"><Link to={studio ? "/admin" : "/projects"}><ArrowLeft className="h-4 w-4" />{studio ? "Studio workspace" : "My projects"}</Link></Button>
    <header className="overflow-hidden rounded-[28px] border border-line bg-card shadow-sm">
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">PROJECT WORKSPACE</span><span className={`admin-status-pill status-${project.status}`}><i aria-hidden="true" />{statusLabel(project.status)}</span></div><h1 className="mt-3 break-words font-display text-3xl font-semibold tracking-tight sm:text-4xl">{project.title}</h1><p className="mt-2 text-sm text-muted-foreground">{serviceCatalog.find(s => s.slug === project.service_slug)?.name ?? "Studio project"} <span className="px-1">·</span> Ref. {project.id.slice(0, 8)} <span className="px-1">·</span> Submitted {new Date(project.created_at).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" })}</p></div><Button variant="outline" size="icon" className="shrink-0 rounded-full" title="Refresh project" aria-label="Refresh project" onClick={() => qc.invalidateQueries({ queryKey: ["project", id] })}><RefreshCw className={isFetching ? "motion-safe:animate-spin" : ""} /></Button></div>
        <div className="mt-7 rounded-2xl bg-muted/50 p-4 sm:p-5"><div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Project progress</p><p className="mt-1 text-sm font-semibold">{statusLabel(project.status)}</p></div><span className="rounded-full border border-line bg-background px-3 py-1.5 text-xs font-semibold tabular-nums">{currentStep >= 0 ? `${currentStep + 1} of ${projectStatuses.length}` : "Updating"}</span></div><div className="flex h-2 gap-1 overflow-hidden rounded-full bg-muted-foreground/15" role="progressbar" aria-label="Project progress" aria-valuemin={0} aria-valuemax={projectStatuses.length} aria-valuenow={Math.max(0,currentStep+1)}>{projectStatuses.map((step,index)=><span key={step} className={`min-w-0 flex-1 rounded-full transition-colors ${index <= currentStep ? "bg-foreground" : "bg-transparent"}`} />)}</div><ol aria-label="Project stages" className="mt-4 flex gap-4 overflow-x-auto pb-1">{projectStatuses.map((step,index)=><li key={step} aria-current={index === currentStep ? "step" : undefined} className={`min-w-[76px] flex-1 text-[10px] leading-snug sm:min-w-0 sm:text-xs ${index === currentStep ? "font-bold text-foreground" : index < currentStep ? "font-medium text-foreground/70" : "text-muted-foreground"}`}><span className={`mb-1.5 grid h-6 w-6 place-items-center rounded-full text-[10px] ${index <= currentStep ? "bg-foreground text-background" : "bg-background text-muted-foreground"}`}>{index < currentStep ? "✓" : index+1}</span>{statusLabel(step)}</li>)}</ol></div>
      </div>
      <nav aria-label="Project sections" className="flex gap-1 overflow-x-auto border-t border-line px-3 py-2 sm:px-5"><a href="#project-plan" className="shrink-0 rounded-full px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Plan</a><a href="#project-payment-summary" className="shrink-0 rounded-full px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Agreement</a><a href="#project-quotes" className="shrink-0 rounded-full px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Invoices</a><a href="#project-delivery-files" className="shrink-0 rounded-full px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Files</a><a href="#project-timeline" className="shrink-0 rounded-full px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Activity</a></nav>
    </header>
    {quoteSummary.data && <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Order summary">
      <div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-muted-foreground">{quoteSummary.data.status === "accepted" ? "Agreed price" : "Quote amount"}</p><p className="mt-2 font-display text-2xl font-semibold tabular-nums">KES {Number(quoteSummary.data.total_amount).toLocaleString("en-KE")}</p></div>
      <div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-muted-foreground">Target delivery</p><p className="mt-2 text-base font-semibold">{quoteSummary.data.delivery_date ? new Date(quoteSummary.data.delivery_date + "T12:00:00").toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" }) : "To be agreed"}</p></div>
      <div className="col-span-2 rounded-2xl border border-line bg-card p-4 sm:col-span-1 sm:p-5"><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-muted-foreground">Payment plan</p><p className="mt-2 text-sm font-semibold">{quoteSummary.data.payment_plan === "50_50" ? "50% deposit · 50% balance" : "100% upfront"}</p></div>
    </section>}
    <div id="project-plan" className="mt-5 scroll-mt-24 rounded-2xl border border-line bg-card p-4 sm:p-5"><ProjectMilestones projectId={id} studio={studio} /></div>

    {project.status === "client_review" && <section className="client-review-banner mt-4 rounded-2xl border border-line bg-card p-5" aria-label="Your turn to review"><p className="text-xs font-semibold uppercase tracking-[.14em] text-muted-foreground">CLIENT REVIEW</p><h2 className="mt-1 font-display text-xl">Your feedback belongs here</h2><p className="mt-2 text-sm text-muted-foreground">Open the review below to preview the latest version, approve it or request specific changes. Your decision and comments are saved in this project.</p><Button type="button" variant="brand" size="pill" className="mt-4" onClick={() => document.getElementById("project-artwork-approvals")?.scrollIntoView({ behavior: "smooth", block: "start" })}>{reviewType === "motion" ? "Review latest edit" : "Review submitted work"} <Check className="h-4 w-4" /></Button></section>}
    <details id="project-artwork-approvals" open={project.status === "client_review"} className="group border-b border-line py-4 scroll-mt-24"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold [&::-webkit-details-marker]:hidden"><span>{reviewTitle}</span><span className="text-xs font-normal text-muted-foreground group-open:hidden">Review versions</span><span className="hidden text-xs font-normal text-muted-foreground group-open:inline">Close</span></summary><div className="pt-3">{isWebDevelopment && <div className="mb-4 rounded-xl border border-line bg-paper-2 p-4"><p className="text-sm font-semibold">Website delivery stages</p><ol className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground sm:grid-cols-5">{["Planning","Design","Development","Testing","Launch"].map((stage,index) => <li key={stage} className="rounded-lg bg-card p-2"><span className="mb-1 block text-[10px] font-semibold text-foreground">0{index+1}</span>{stage}</li>)}</ol><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Review shared previews and test links as the site takes shape. Send feedback with the page name and a clear description of what should change.</p></div>}<ProjectArtworkReview projectId={id} studio={studio} reviewType={reviewType} /></div></details>


    <details id="project-payment-summary" className="group mt-4 border-b border-line py-4 scroll-mt-24"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold [&::-webkit-details-marker]:hidden"><span>Payments &amp; agreement</span><span className="text-xs font-normal text-muted-foreground group-open:hidden">{project.payment_stage === "not_agreed" ? "Not agreed" : paymentStageLabel(project.payment_stage)}</span><span className="hidden text-xs font-normal text-muted-foreground group-open:inline">Close</span></summary><div className="grid gap-3 pt-4 sm:grid-cols-2"><div className="rounded-2xl border border-line bg-card p-5"><p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Payment preference</p><p className="mt-2 font-display text-xl">{paymentPreferenceLabel(project.payment_preference)}</p></div><div className="rounded-2xl border border-line bg-card p-5"><p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Payment stage</p><p className="mt-2"><span className={`admin-payment-chip ${project.payment_stage === "not_agreed" ? "is-warning" : "is-agreed"}`}>{project.payment_stage === "not_agreed" ? "! " : "✓ "}{paymentStageLabel(project.payment_stage)}</span></p></div><p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">Payment stages are recorded by the studio and are not automatic payment confirmations. External platform payments remain subject to that platform's own records and terms.</p></div></details>

    <details id="project-quotes" className="group border-b border-line py-4 scroll-mt-24"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold [&::-webkit-details-marker]:hidden"><span>Quotes &amp; invoices</span><span className="text-xs font-normal text-muted-foreground group-open:hidden">View agreement</span><span className="hidden text-xs font-normal text-muted-foreground group-open:inline">Close</span></summary><div className="pt-3"><ProjectQuotes projectId={id} studio={studio} project={{ title: project.title, contact_name: project.contact_name, contact_email: project.contact_email, payment_preference: project.payment_preference }} /></div></details>
    {["discuss", "direct", "upfront"].includes(project.payment_preference) && <div id="project-payments" className="mt-4 scroll-mt-24"><ProjectPayments projectId={id} studio={studio} /></div>}
    {project.status === "delivered" && <ProjectReview projectId={id} studio={studio} />}

    <div className="mt-5 grid items-start gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="space-y-4">
        <details className="group border-b border-line py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold [&::-webkit-details-marker]:hidden"><span>Project brief</span><span className="text-xs font-normal text-muted-foreground group-open:hidden">View submitted details</span><span className="hidden text-xs font-normal text-muted-foreground group-open:inline">Close</span></summary><div className="pt-3"><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">{project.description}</p><div className="mt-5 border-t border-line pt-4 text-xs text-muted-foreground">Submitted by <strong className="font-medium text-foreground">{project.contact_name}</strong> · {project.contact_email}</div></div></details>
        <section id="project-delivery-files" className="scroll-mt-24 rounded-xl border border-line/70 bg-card p-4 sm:p-5"><div className="flex items-center justify-between gap-3"><div><h2 className="font-display text-lg">{reviewType === "motion" ? "Final files" : "Delivery files"}</h2><p className="mt-1 text-xs text-muted-foreground">Final work shared by the studio appears here.</p></div><span className="rounded-full bg-paper-2 px-3 py-1 text-xs">{visibleFiles.length} files</span></div>{visibleFiles.length ? <div className="mt-5 grid gap-2"><div className="grid gap-3 sm:grid-cols-2">{visibleFiles.map((file, index) => <div key={file.path} className="overflow-hidden rounded-xl border border-line bg-background">{imageUrls[file.path] ? <button type="button" onClick={() => { const url = imageUrls[file.path]; if (url) setPreview({url,label:`Image ${index + 1}`}); }} className="block aspect-video w-full overflow-hidden bg-muted"><img src={imageUrls[file.path]} alt={`Preview of delivered image ${index + 1}`} loading="lazy" className="h-full w-full object-cover"/></button> : <div className="grid aspect-video place-items-center bg-muted/50"><FileText className="h-7 w-7 text-muted-foreground"/></div>}<div className="flex items-center justify-between gap-2 p-3"><span className="min-w-0 text-xs font-medium">File {index + 1} · {file.name.split(".").pop()?.toUpperCase() ?? "FILE"}</span><Button variant="outline" size="icon" aria-label={`Download file ${index + 1}`} onClick={() => { setError(""); downloadDelivery(file.path,file.name).catch(() => setError("The file could not be downloaded. Please try again.")); }}><Download className="h-4 w-4"/></Button></div></div>)}</div><Button type="button" variant="brand-outline" size="pill" className="mt-4" onClick={() => { visibleFiles.forEach(file => { void downloadDelivery(file.path,file.name).catch(() => setError("One or more files could not be downloaded. Please try again.")); }); }}> <Download className="h-4 w-4"/>Download all</Button></div> : <div className="mt-5 rounded-xl bg-paper-2/60 p-5 text-center"><FileText className="mx-auto h-6 w-6 text-muted-foreground" /><p className="mt-2 text-sm font-medium">{project.status === "delivered" ? "Delivery confirmation" : "No files shared yet"}</p><p className="mt-1 text-xs text-muted-foreground">{project.status === "delivered" ? project.progress_note : "Your files will appear here when the studio shares them."}</p></div>}<div className="mt-5 flex flex-wrap gap-2"><Button asChild variant="brand-outline" size="pill"><a href={`${studioWhatsApp}?text=${encodeURIComponent(`Hello Muchera, I have a question about my project: ${project.title}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a></Button><Button asChild variant="outline" size="pill"><a href={`mailto:${studioEmail}?subject=${encodeURIComponent(`Project: ${project.title}`)}`}>Email studio</a></Button></div></section>
      </div>
      <details id="project-timeline" className="group border-b border-line py-4 scroll-mt-24"><summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden"><Clock3 className="h-4 w-4 text-muted-foreground" />Project timeline</summary><div className="pt-3">{project.updates.length ? <ol className="mt-5 space-y-5">{project.updates.map(update => <li key={update.id} className="relative border-l border-line pl-5 last:border-transparent"><span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-foreground ring-4 ring-card" /><p className="text-sm font-semibold">{statusLabel(update.status)}</p><p className="mt-1 text-xs text-muted-foreground">{<time dateTime={update.created_at} title={fullDate(update.created_at)}>{relativeTime(update.created_at)}</time>}</p>{update.note && <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{update.note}</p>}</li>)}</ol> : <p className="mt-3 text-sm text-muted-foreground">Updates from the studio will appear here.</p>}</div></details>
    </div>

    {!studio && <div className="mt-7 flex flex-wrap items-center gap-3"><Button asChild variant="brand-outline" size="pill"><Link to="/projects" search={{tab:"new"}} onClick={() => { try { sessionStorage.setItem(projectDraftKey, JSON.stringify({ title: project.title, service_slug: project.service_slug, description: `I’d like something similar to my previous project: ${project.title}. Please help me plan the details.` })); } catch {} }}>Order something similar</Link></Button><span className="text-xs text-muted-foreground">We’ll prefill the service and project title.</span></div>}
    {studio && <section className="mt-8 rounded-2xl border border-line bg-card p-5 sm:p-7"><div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">STUDIO CONTROLS</p><h2 className="mt-2 font-display text-2xl">Post a project update</h2><p className="mt-1 text-sm text-muted-foreground">Update progress, record the agreed payment stage and share delivery files with the client.</p></div><form className="mt-6 grid max-w-3xl gap-5 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); setError(""); const parsed = projectUpdateInput.safeParse({ id, status, progress_note: note, delivery_files: files, payment_stage: paymentStage }); if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the update."); return; } mutation.mutate({ data: parsed.data }); }}>
      <div className="space-y-2"><Label htmlFor="project-status">Progress</Label><select id="project-status" className="h-11 w-full rounded-xl border border-line bg-background px-3 text-sm" value={status} onChange={e => setStatus(e.target.value)}>{projectStatuses.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="project-payment-stage">Payment stage</Label><select id="project-payment-stage" className="h-11 w-full rounded-xl border border-line bg-background px-3 text-sm" value={paymentStage} onChange={e => { const parsed = paymentStageSchema.safeParse(e.target.value); if (parsed.success) setPaymentStage(parsed.data); }}>{paymentStages.map(stage => <option key={stage} value={stage}>{paymentStageLabels[stage]}</option>)}</select><p className="text-xs text-muted-foreground">This records agreed payment progress; it does not confirm or process a transaction.</p></div>
      <div className="space-y-2 sm:col-span-2"><Label htmlFor="project-note">Client-visible update</Label><Textarea id="project-note" value={note} onChange={e => setNote(e.target.value)} maxLength={3000} rows={4} placeholder="Write a clear update for the client…" /></div>
      <div className="space-y-2 sm:col-span-2"><Label htmlFor="delivery-upload" className="flex items-center gap-2"><Upload className="h-4 w-4" />Add delivery file</Label><input id="delivery-upload" type="file" disabled={uploading || mutation.isPending} accept=".pdf,.jpg,.jpeg,.png,.webp,.zip,.mp4" className="block w-full rounded-xl border border-line bg-background p-3 text-sm" onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ""; }} /><p className="text-xs text-muted-foreground">PDF, images, ZIP or MP4 · 20 MB each · 10 files maximum. Save the update to share files with the client.</p></div>
      {files.map(file => <p key={file.path} className="break-all text-xs text-muted-foreground sm:col-span-2">{file.name}</p>)}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Button type="submit" variant="brand" disabled={uploading || mutation.isPending}><Save className="h-4 w-4" />{uploading ? "Uploading…" : mutation.isPending ? "Saving…" : "Save project update"}</Button>{mutation.isSuccess && <p role="status" className="text-sm text-muted-foreground">{mutation.data.emailStatus === "sent" ? "Project update saved and email sent to the client." : mutation.data.emailStatus === "suppressed" ? "Project update saved. This client cannot receive app emails." : mutation.data.emailStatus === "failed" ? "Project update saved, but the email could not be sent. Do not repost the update; contact the client directly." : "Project update saved."}</p>}</div>
    </form></section>}
    {(error || mutation.isError) && <p role="alert" className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error || "The project update could not be saved. Please try again."}</p>}
    {preview && <div role="dialog" aria-modal="true" aria-label="Delivered file preview" className="client-file-lightbox fixed inset-0 z-[100] grid place-items-center bg-[var(--admin-scrim)] p-4" onClick={() => setPreview(null)}><div className="relative max-h-[90vh] max-w-5xl" onClick={event => event.stopPropagation()}><button type="button" onClick={() => setPreview(null)} className="absolute -right-2 -top-12 min-h-10 rounded-full border client-lightbox-close px-4 text-sm font-semibold">Close preview</button><img src={preview.url} alt={preview.label} className="max-h-[82vh] max-w-full rounded-xl object-contain"/><p className="mt-2 client-lightbox-caption text-center text-xs">{preview.label}</p></div></div>}
  </main></DialogContent></Dialog>;
}
