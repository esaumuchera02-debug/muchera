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
  const paymentHistory = useQuery({
    queryKey: ["project-payment-history", id],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("project_payments")
        .select("id,payment_type,amount,status,payment_method,mpesa_receipt,created_at,paid_at")
        .eq("project_id", id).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Array<{id:string;payment_type:"deposit"|"full"|"balance";amount:number;status:"pending"|"paid"|"failed";payment_method:"mpesa"|"paypal"|null;mpesa_receipt:string|null;created_at:string;paid_at:string|null}>;
    },
    refetchInterval: 10000,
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
  const [activeTab, setActiveTab] = useState<"overview" | "payment" | "review" | "files" | "brief">("overview");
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
  return <Dialog open onOpenChange={open => { if (!open) void navigate({ to: "/projects", search: { tab: "projects" } }); }}>
    <DialogContent className="client-project-dialog max-h-[94vh] max-w-6xl overflow-y-auto p-0">
      <DialogTitle className="sr-only">Project: {project.title}</DialogTitle>
      <DialogDescription className="sr-only">A simple workspace for project progress, approvals, payments and files.</DialogDescription>
      <main className="container-x py-5 pb-24 sm:py-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Button asChild variant="ghost" className="-ml-2"><Link to={studio ? "/admin" : "/projects"}><ArrowLeft className="h-4 w-4" />{studio ? "Studio workspace" : "My projects"}</Link></Button>
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => { void qc.invalidateQueries({ queryKey: ["project", id] }); void qc.invalidateQueries({ queryKey: ["project-order-summary", id] }); }}><RefreshCw className={isFetching ? "mr-2 h-3.5 w-3.5 motion-safe:animate-spin" : "mr-2 h-3.5 w-3.5"} />Refresh</Button>
        </div>

        <header className="overflow-hidden rounded-[24px] border border-line bg-card shadow-sm">
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="min-w-0 flex-1 break-words font-display text-2xl font-semibold tracking-tight sm:text-3xl">{project.title}</h1>
              <span className={`admin-status-pill status-${project.status}`}><i aria-hidden="true" />{statusLabel(project.status)}</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{projectService?.name ?? "Studio project"} · Ref. {project.id.slice(0, 8)} · Submitted {new Date(project.created_at).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" })}</p>
            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">{quoteSummary.data?.status === "accepted" ? "Quote accepted" : quoteSummary.data?.status === "sent" ? "Quote sent" : statusLabel(project.status)}</p>
              <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">{currentStep >= 0 ? `${currentStep + 1} of ${projectStatuses.length}` : "Updating"}</span>
            </div>
            <div className="mt-2 flex h-1.5 gap-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Project progress" aria-valuemin={0} aria-valuemax={projectStatuses.length} aria-valuenow={Math.max(0, currentStep + 1)}>
              {projectStatuses.map((step,index)=><span key={step} className={`min-w-0 flex-1 rounded-full ${index <= currentStep ? "bg-foreground" : "bg-muted-foreground/15"}`} />)}
            </div>
            <details className="mt-3">
              <summary className="w-fit cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">View all project stages</summary>
              <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{projectStatuses.map((step,index)=><li key={step} className={`rounded-lg px-3 py-2 text-xs ${index===currentStep ? "bg-foreground text-background" : "bg-muted text-muted-foreground"}`}>{index+1}. {statusLabel(step)}</li>)}</ol>
            </details>
          </div>
          <nav aria-label="Project sections" className="flex gap-1 overflow-x-auto border-t border-line px-3 py-2 sm:px-5">
            {([{id:"overview",label:"Overview"},{id:"payment",label:"Payment"},{id:"review",label:"Review",hidden:!(project.status==="client_review" || project.status==="delivered")},{id:"files",label:"Files",count:visibleFiles.length},{id:"brief",label:"Brief"}] as const).filter(tab=>!tab.hidden).map(tab=><button key={tab.id} type="button" aria-current={activeTab===tab.id ? "page" : undefined} aria-pressed={activeTab===tab.id} onClick={()=>setActiveTab(tab.id)} className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${activeTab===tab.id ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>{tab.label}{tab.id==="files" && <span className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${activeTab===tab.id ? "bg-background/15" : "bg-muted"}`}>{visibleFiles.length}</span>}</button>)}
          </nav>
        </header>

        <div className="mt-5 min-w-0">
          {activeTab === "overview" && <div className="space-y-5">
            {!studio && <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
              <p className="text-xs font-semibold text-muted-foreground">NEXT STEP</p>
              {quoteSummary.data?.status === "sent" ? <>
                <h2 className="mt-2 font-display text-xl font-semibold">Review and accept your quote</h2>
                <p className="mt-1 text-sm text-muted-foreground">Your studio has sent a quote. Review the scope and payment terms before proceeding.</p>
                <Button type="button" variant="brand" size="pill" className="mt-4" onClick={()=>setActiveTab("payment")}>Review quote <FileText className="h-4 w-4"/></Button>
              </> : quoteSummary.data?.status === "accepted" ? <>
                <h2 className="mt-2 font-display text-xl font-semibold">{project.status==="client_review" ? "Review the latest work" : "Your project agreement is active"}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{project.status==="client_review" ? "The studio has shared work for your approval." : "Your accepted quote is locked. Continue to payment to settle the next amount due."}</p>
                {project.status!=="client_review" && ["discuss","direct","upfront"].includes(project.payment_preference) ? <div className="mt-4"><ProjectPayments projectId={id} studio={studio} compact/></div> : <Button type="button" variant="brand" size="pill" className="mt-4" onClick={()=>setActiveTab(project.status==="client_review" ? "review" : "payment")}>{project.status==="client_review" ? "Review work" : "Continue to payment"} <Check className="h-4 w-4"/></Button>}
              </> : <>
                <h2 className="mt-2 font-display text-xl font-semibold">{statusLabel(project.status)}</h2>
                <p className="mt-1 text-sm text-muted-foreground">The studio will update this space when your next action is ready.</p>
              </>}
            </section>}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-line bg-card p-4"><p className="text-xs text-muted-foreground">{quoteSummary.data?.status==="accepted" ? "Agreed price" : "Quote amount"}</p><p className="mt-1 font-display text-xl font-semibold tabular-nums">{quoteSummary.data ? `KES ${Number(quoteSummary.data.total_amount).toLocaleString("en-KE")}` : "Pending"}</p></div>
              <div className="rounded-2xl border border-line bg-card p-4"><p className="text-xs text-muted-foreground">Target delivery</p><p className="mt-1 text-sm font-semibold">{quoteSummary.data?.delivery_date ? new Date(quoteSummary.data.delivery_date+"T12:00:00").toLocaleDateString("en-KE",{day:"2-digit",month:"short",year:"numeric"}) : "To be agreed"}</p></div>
              <div className="col-span-2 rounded-2xl border border-line bg-card p-4 sm:col-span-1"><p className="text-xs text-muted-foreground">Payment plan</p><p className="mt-1 text-sm font-semibold">{quoteSummary.data ? quoteSummary.data.payment_plan==="50_50" ? "50% deposit · 50% balance" : "100% upfront" : "Awaiting quote"}</p></div>
            </section>
            <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
              <div className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-muted-foreground"/><h2 className="font-display text-lg font-semibold">Recent activity</h2></div>
              {project.updates.length ? <ol className="mt-4 space-y-4">{project.updates.slice(0,3).map(update=><li key={update.id} className="relative border-l border-line pl-4 last:border-transparent"><span className="absolute -left-[4px] top-1 h-2 w-2 rounded-full bg-foreground ring-4 ring-card"/><p className="text-sm font-medium">{statusLabel(update.status)}</p>{update.note && <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{update.note}</p>}<time dateTime={update.created_at} title={fullDate(update.created_at)} className="mt-1 block text-[11px] text-muted-foreground">{relativeTime(update.created_at)}</time></li>)}</ol> : <p className="mt-3 text-sm text-muted-foreground">Studio updates will appear here.</p>}
            </section>
          </div>}
          {activeTab === "payment" && <section className="space-y-4">
            <div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><h2 className="font-display text-xl font-semibold">Payment & agreement</h2><p className="mt-1 text-sm text-muted-foreground">Your accepted quote, contract, invoice and verified payment history.</p><ProjectQuotes projectId={id} studio={studio} project={{title:project.title,contact_name:project.contact_name,contact_email:project.contact_email,payment_preference:project.payment_preference}} /></div>
                        {paymentHistory.isLoading ? <p className="text-sm text-muted-foreground">Loading payment history…</p> : paymentHistory.isError ? <p role="alert" className="text-sm text-destructive">Payment history could not be loaded. Refresh and try again.</p> : <section className="rounded-2xl border border-line bg-card p-4 sm:p-5"><h3 className="font-semibold">Payment history</h3>{paymentHistory.data?.length ? <div className="mt-3 space-y-2">{paymentHistory.data.map(item=><article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3"><div><p className="text-sm font-semibold">{item.payment_type==="deposit" ? "50% deposit" : item.payment_type==="balance" ? "50% balance" : "Full payment"} · KES {Number(item.amount).toLocaleString("en-KE")}</p><p className="mt-1 text-xs text-muted-foreground">{item.payment_method==="paypal" ? "PayPal" : item.payment_method==="mpesa" ? "M-PESA" : "Payment"} · {new Date(item.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})}</p>{item.mpesa_receipt && <p className="mt-1 text-xs text-muted-foreground">Receipt: {item.mpesa_receipt}</p>}</div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium capitalize">{item.status}</span></article>)}</div> : <p className="mt-3 text-sm text-muted-foreground">No payments recorded yet.</p>}</section>}
          </section>}
          {activeTab === "review" && (project.status==="client_review" || project.status==="delivered") && <section className="space-y-4">
            <div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><h2 className="font-display text-xl font-semibold">{reviewTitle}</h2><p className="mt-1 text-sm text-muted-foreground">Review versions, leave precise feedback and record your decision.</p><ProjectArtworkReview projectId={id} studio={studio} reviewType={reviewType}/></div>
            {project.status==="delivered" && <ProjectReview projectId={id} studio={studio} serviceSlug={project.service_slug} projectTitle={project.title}/>}
          </section>}
          {activeTab === "files" && <section id="project-delivery-files" className="rounded-2xl border border-line bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3"><div><h2 className="font-display text-xl font-semibold">{reviewType==="motion" ? "Final files" : "Delivery files"}</h2><p className="mt-1 text-sm text-muted-foreground">Files shared by the studio.</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs tabular-nums">{visibleFiles.length}</span></div>
            {visibleFiles.length ? <div className="mt-4 space-y-2">{visibleFiles.map(file=><div key={file.path} className="flex min-w-0 items-center gap-3 rounded-xl border border-line p-2.5">{imageUrls[file.path] ? <button type="button" onClick={()=>{const url=imageUrls[file.path];if(url)setPreview({url,label:file.name});}} className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-muted"><img src={imageUrls[file.path]} alt={`Preview of ${file.name}`} loading="lazy" className="h-full w-full object-cover"/></button> : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-muted"><FileText className="h-5 w-5 text-muted-foreground"/></span>}<span className="min-w-0 flex-1 truncate text-xs font-medium">{file.name}</span><Button variant="outline" size="icon" aria-label={`Download ${file.name}`} onClick={()=>{setError("");downloadDelivery(file.path,file.name).catch(()=>setError("The file could not be downloaded. Please try again."));}}><Download className="h-4 w-4"/></Button></div>)}
              <Button type="button" variant="outline" size="sm" className="w-full" onClick={()=>{visibleFiles.forEach(file=>{void downloadDelivery(file.path,file.name).catch(()=>setError("One or more files could not be downloaded. Please try again."));});}}><Download className="mr-2 h-4 w-4"/>Download all</Button>
            </div> : <div className="mt-4 rounded-xl border border-dashed p-6 text-center"><FileText className="mx-auto h-5 w-5 text-muted-foreground"/><p className="mt-2 text-sm font-medium">No files yet</p><p className="mt-1 text-xs text-muted-foreground">Final files will appear here when the studio shares them.</p></div>}
          </section>}
          {activeTab === "brief" && <section className="space-y-4">
            <div className="rounded-2xl border border-line bg-card p-4 sm:p-5"><h2 className="font-display text-xl font-semibold">Original project brief</h2><p className="mt-1 text-sm text-muted-foreground">The details you submitted to the studio.</p><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">{project.description}</p><div className="mt-4 border-t border-line pt-3 text-xs text-muted-foreground">Submitted by <strong className="font-medium text-foreground">{project.contact_name}</strong> · {project.contact_email}</div></div>
            <ProjectMilestones projectId={id} studio={studio} department={projectService?.department==="motion" ? "motion" : projectService?.department==="printing" ? "printing" : projectService?.department==="design" ? "design" : "other"}/>
          </section>}
          {!studio && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-3 sm:px-4"><a href={`${studioWhatsApp}?text=${encodeURIComponent(`Hello Muchera, I have a question about my project: ${project.title}`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-xs font-semibold hover:bg-muted"><MessageCircle className="h-4 w-4"/>WhatsApp</a><a href={`mailto:${studioEmail}?subject=${encodeURIComponent(`Project: ${project.title}`)}`} className="inline-flex min-h-10 items-center rounded-full px-3 text-xs font-semibold hover:bg-muted">Email</a><span className="hidden h-5 w-px bg-line sm:block"/><Link to="/projects" search={{tab:"new"}} onClick={()=>{try{sessionStorage.setItem(projectDraftKey,JSON.stringify({title:project.title,service_slug:project.service_slug,description:`I’d like something similar to my previous project: ${project.title}. Please help me plan the details.`}));}catch{}}} className="ml-auto inline-flex min-h-10 items-center rounded-full px-3 text-xs font-semibold text-primary hover:bg-muted">Order similar</Link></div>}
        </div>

        {studio && <section className="mt-8 rounded-2xl border border-line bg-card p-5 sm:p-7"><div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">STUDIO CONTROLS</p><h2 className="mt-2 font-display text-2xl">Post a project update</h2><p className="mt-1 text-sm text-muted-foreground">Update progress, record the agreed payment stage and share delivery files with the client.</p></div><form className="mt-6 grid max-w-3xl gap-5 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); setError(""); const parsed = projectUpdateInput.safeParse({ id, status, progress_note: note, delivery_files: files, payment_stage: paymentStage }); if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the update."); return; } mutation.mutate({ data: parsed.data }); }}>
          <div className="space-y-2"><Label htmlFor="project-status">Progress</Label><select id="project-status" className="h-11 w-full rounded-xl border border-line bg-background px-3 text-sm" value={status} onChange={e => setStatus(e.target.value)}>{projectStatuses.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></div>
          <div className="space-y-2"><Label htmlFor="project-payment-stage">Payment stage</Label><select id="project-payment-stage" className="h-11 w-full rounded-xl border border-line bg-background px-3 text-sm" value={paymentStage} onChange={e => { const parsed = paymentStageSchema.safeParse(e.target.value); if (parsed.success) setPaymentStage(parsed.data); }}>{paymentStages.map(stage => <option key={stage} value={stage}>{paymentStageLabels[stage]}</option>)}</select><p className="text-xs text-muted-foreground">This records agreed payment progress; it does not confirm or process a transaction.</p></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="project-note">Client-visible update</Label><Textarea id="project-note" value={note} onChange={e => setNote(e.target.value)} maxLength={3000} rows={4} placeholder="Write a clear update for the client…" /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="delivery-upload" className="flex items-center gap-2"><Upload className="h-4 w-4" />Add delivery file</Label><input id="delivery-upload" type="file" disabled={uploading || mutation.isPending} accept=".pdf,.jpg,.jpeg,.png,.webp,.zip,.mp4" className="block w-full rounded-xl border border-line bg-background p-3 text-sm" onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ""; }} /><p className="text-xs text-muted-foreground">PDF, images, ZIP or MP4 · 20 MB each · 10 files maximum. Save the update to share files with the client.</p></div>
          {files.map(file => <p key={file.path} className="break-all text-xs text-muted-foreground sm:col-span-2">{file.name}</p>)}
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Button type="submit" variant="brand" disabled={uploading || mutation.isPending}><Save className="h-4 w-4" />{uploading ? "Uploading…" : mutation.isPending ? "Saving…" : "Save project update"}</Button>{mutation.isSuccess && <p role="status" className="text-sm text-muted-foreground">{mutation.data.emailStatus === "sent" ? "Project update saved and email sent to the client." : mutation.data.emailStatus === "suppressed" ? "Project update saved. This client cannot receive app emails." : mutation.data.emailStatus === "failed" ? "Project update saved, but the email could not be sent. Do not repost the update; contact the client directly." : "Project update saved."}</p>}</div>
        </form></section>}

        {(error || mutation.isError) && <p role="alert" className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error || "The project update could not be saved. Please try again."}</p>}
        {preview && <div role="dialog" aria-modal="true" aria-label="Delivered file preview" className="client-file-lightbox fixed inset-0 z-[100] grid place-items-center bg-[var(--admin-scrim)] p-4" onClick={() => setPreview(null)}><div className="relative max-h-[90vh] max-w-5xl" onClick={event => event.stopPropagation()}><button type="button" onClick={() => setPreview(null)} className="absolute -right-2 -top-12 min-h-10 rounded-full border client-lightbox-close px-4 text-sm font-semibold">Close preview</button><img src={preview.url} alt={preview.label} className="max-h-[82vh] max-w-full rounded-xl object-contain" /><p className="mt-2 client-lightbox-caption text-center text-xs">{preview.label}</p></div></div>}
      </main>
    </DialogContent>
  </Dialog>;
}
