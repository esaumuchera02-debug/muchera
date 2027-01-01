import { useEffect, useMemo, useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { projectBaseInput, projectDraftKey, projectInput, kenyanPhoneSchema } from "@/lib/projects";
import { submitProject } from "@/lib/projects.functions";
import { serviceCatalog } from "@/lib/service-catalog";
import { paymentPreferenceLabels, paymentPreferenceSchema, paymentPreferences, type PaymentPreference } from "@/lib/creative-payments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BriefAssistant } from "@/components/site/BriefAssistant";
import { Check, ChevronLeft, ChevronRight, Clapperboard, LockKeyhole, Palette, Printer, Send, Sparkles, WalletCards, CreditCard, ShieldCheck, BriefcaseBusiness, Store } from "lucide-react";

type Draft = { title: string; description: string; service_slug: string; contact_name: string; contact_email: string; contact_phone: string; payment_preference: PaymentPreference };
const blankDraft: Draft = { title: "", description: "", service_slug: "", contact_name: "", contact_email: "", contact_phone: "", payment_preference: "discuss" };
const prompts = ["Goal", "Audience", "Style", "References"] as const;
const promptText: Record<typeof prompts[number], string> = {
  Goal: "Goal: I want this project to help me…\n",
  Audience: "Audience: This is for…\n",
  Style: "Style: I like a look or feel that is…\n",
  References: "References: Examples or files I can share…\n",
};
function serviceIcon(department: string) { return department === "printing" ? Printer : department === "motion" ? Clapperboard : Palette; }

const projectRoute = getRouteApi("/_authenticated/projects/");
const departmentFilters = [{ id: "all", label: "All services" }, { id: "design", label: "Design" }, { id: "printing", label: "Print" }, { id: "motion", label: "Motion" }] as const;

export function ProjectSubmission() {
  const currentSearch = projectRoute.useSearch();
  const { serviceDepartment } = currentSearch;
  const navigate = projectRoute.useNavigate();
  const department = departmentFilters.some(filter => filter.id === serviceDepartment) ? serviceDepartment : "all";
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [deadline, setDeadline] = useState("");
  const [serviceAnswers, setServiceAnswers] = useState<Record<string, string>>({});
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [attachmentNotice, setAttachmentNotice] = useState("");
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showAi, setShowAi] = useState(false);
  const [submittedId, setSubmittedId] = useState("");
  const [userNameKnown, setUserNameKnown] = useState(false);
  const [emailLocked, setEmailLocked] = useState(false);
  const [serviceSearch, setServiceSearch] = useState("");
  const qc = useQueryClient();
  const submit = useServerFn(submitProject);
  const mutation = useMutation({ mutationFn: async (data: ReturnType<typeof projectInput.parse>) => {
    const result = await submit({ data });
    if (!referenceFile) return { id: result.id, attachmentNotice: "" };
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return { id: result.id, attachmentNotice: "Your order was submitted, but the reference file could not be attached. Open your project to upload it." };
    const safeName = referenceFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 140) || "reference-file";
    const path = `${result.id}/${crypto.randomUUID()}-${safeName}`;
    const uploaded = await supabase.storage.from("project-workroom-files").upload(path, referenceFile, { contentType: referenceFile.type || "application/octet-stream", upsert: false });
    if (uploaded.error) return { id: result.id, attachmentNotice: "Your order was submitted, but the reference file did not upload. You can add it from your project workspace." };
    const savedFile = await (supabase as any).from("project_files").insert({ project_id: result.id, uploaded_by: auth.user.id, file_name: referenceFile.name.slice(0, 180), storage_path: path, mime_type: referenceFile.type || "application/octet-stream", size_bytes: referenceFile.size });
    if (savedFile.error) {
      await supabase.storage.from("project-workroom-files").remove([path]);
      return { id: result.id, attachmentNotice: "Your order was submitted, but the reference file could not be linked. You can add it from your project workspace." };
    }
    return { id: result.id, attachmentNotice: "Reference file attached to your project." };
  }, onSuccess: async result => {
    setAttachmentNotice(result.attachmentNotice);
    sessionStorage.removeItem(projectDraftKey);
    await Promise.all([qc.invalidateQueries({ queryKey: ["projects"] }), qc.invalidateQueries({ queryKey: ["project-live-topics"] })]);
    sessionStorage.setItem("client-new-project-highlight", result.id);
    setSubmittedId(result.id);
  } });
  const services = useMemo(() => serviceCatalog.filter(s => s.slug !== "phone-accessories" && (department === "all" || s.department === department) && (!serviceSearch || `${s.name} ${s.description}`.toLowerCase().includes(serviceSearch.toLowerCase()))), [serviceSearch, department]);
  const selectedService = serviceCatalog.find(service => service.slug === draft.service_slug);
  const creative = selectedService && selectedService.department !== "printing";
  const serviceQuestions = selectedService?.department === "printing"
    ? [{ key: "document", label: "What are you printing?", placeholder: "e.g. Notes, reports, booklets, posters" }, { key: "quantity", label: "How many pages or copies?", placeholder: "e.g. 120 pages, 5 copies" }, { key: "printSpecs", label: "Print preferences", placeholder: "e.g. A4, colour, double-sided, binding" }]
    : selectedService?.department === "motion"
      ? [{ key: "videoType", label: "What video do you need?", placeholder: "e.g. Reel, advert, event recap" }, { key: "duration", label: "Expected length and platform", placeholder: "e.g. 30 seconds for Instagram" }, { key: "assets", label: "Assets available", placeholder: "e.g. Raw footage, logo, script, voice-over" }]
      : [{ key: "designType", label: "What should we create?", placeholder: "e.g. Logo, poster, brand identity" }, { key: "usage", label: "Where will it be used?", placeholder: "e.g. Instagram, print, storefront" }, { key: "brandAssets", label: "Existing brand assets", placeholder: "e.g. Logo, colours, fonts, reference links" }];
  const fieldClass = "h-12 w-full rounded-xl border border-line bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  useEffect(() => {
    let cached: Partial<Draft> = {};
    try {
      const raw = sessionStorage.getItem(projectDraftKey);
      if (raw) {
        const value: unknown = JSON.parse(raw);
        const parsed = projectBaseInput.pick({ title: true, description: true, service_slug: true, payment_preference: true, contact_phone: true }).partial().safeParse(value);
        if (parsed.success) cached = Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined)) as Partial<Draft>;
      }
    } catch { sessionStorage.removeItem(projectDraftKey); }
    void supabase.auth.getUser().then(({ data }) => {
      const user = data.user;
      const knownName = String(user?.user_metadata?.["full_name"] ?? user?.user_metadata?.["name"] ?? "").trim();
      setUserNameKnown(knownName.length > 1);
      setEmailLocked(!!user?.email);
      setDraft(prev => ({ ...prev, ...cached, contact_name: prev.contact_name || knownName, contact_email: user?.email ?? "" }));
      if (cached.title && cached.description && cached.service_slug) setStep(2);
      setHydrated(true);
    });
  }, []);
  useEffect(() => {
    const onBrief = (event: Event) => { const detail = (event as CustomEvent<Partial<Draft>>).detail; if (!detail) return; setDraft(current => ({ ...current, ...detail })); setStep(2); setShowAi(false); };
    window.addEventListener("client-brief-drafted", onBrief);
    return () => window.removeEventListener("client-brief-drafted", onBrief);
  }, []);
  useEffect(() => {
    if (!hydrated || submittedId) return;
    try { sessionStorage.setItem(projectDraftKey, JSON.stringify({ title:draft.title, description:draft.description, service_slug:draft.service_slug, payment_preference:draft.payment_preference, contact_phone:draft.contact_phone, serviceAnswers, deadline })); setSaved(true); }
    catch { setSaved(false); }
  }, [draft, serviceAnswers, deadline, submittedId, hydrated]);
  useEffect(() => {
    if (!hydrated || submittedId || (!draft.title && !draft.description && !draft.service_slug)) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft, submittedId, hydrated]);
  function update<K extends keyof Draft>(key: K, value: Draft[K]) { setDraft(current => ({ ...current, [key]: value })); }
  function addPrompt(label: typeof prompts[number]) { update("description", draft.description + (draft.description && !draft.description.endsWith("\n") ? "\n\n" : "") + promptText[label]); }
  function validateStep() {
    setError("");
    if (step === 1 && !draft.service_slug) { setError("Choose the service you need to continue."); return false; }
    if (step === 2) {
      if (draft.title.trim().length < 3) { setError("Add a short title for your project."); return false; }
      if (draft.description.trim().length < 15) { setError("Tell us a little more about what you need (at least 15 characters)."); return false; }
    }
    if (step === 3) {
      if (draft.contact_name.trim().length < 2) { setError("Add the name we should use to contact you."); return false; }
      if (!draft.contact_email.trim()) { setError("We need an email address to reply to you."); return false; }
      if (!kenyanPhoneSchema.safeParse(draft.contact_phone).success) { setError("Enter a valid Kenyan M-PESA number, e.g. 0712345678."); return false; }
    }
    return true;
  }
  function send() {
    setError("");
    const serviceDetailLines = serviceQuestions.flatMap(question => { const answer = serviceAnswers[question.key] ?? ""; return answer.trim() ? [`${question.label}: ${answer.trim()}`] : []; });
    const description = [
      draft.description.trim(),
      serviceDetailLines.length ? `SERVICE-SPECIFIC DETAILS\n${serviceDetailLines.join("\n")}` : "",
      deadline ? `Preferred deadline: ${deadline}` : "",
    ].filter(Boolean).join("\n\n");
    const parsed = projectInput.safeParse({ ...draft, description });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Please check your project details."); setStep(2); return; }
    mutation.mutate(parsed.data);
  }
  if (submittedId) return <section className="client-submit-success rounded-3xl border border-line bg-card p-6 text-center sm:p-10" aria-live="polite"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><Check className="h-8 w-8" /></span><h2 className="mt-5 font-display text-3xl">Brief sent.</h2><p className="mt-2 text-sm text-muted-foreground">We’ll be in touch by email. You can follow your project right here.</p>{attachmentNotice && <p role="status" className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground">{attachmentNotice}</p>}<div className="mt-7 flex flex-wrap justify-center gap-3"><Button asChild variant="brand" size="pill"><Link to="/projects/$project" params={{project:submittedId}}>View my project <ChevronRight className="h-4 w-4"/></Link></Button><Button variant="outline" size="pill" onClick={() => { setDraft(blankDraft); setDeadline(""); setStep(1); setSubmittedId(""); setError(""); mutation.reset(); }}>Start another</Button></div></section>;
  return <section id="submit-brief" aria-labelledby="submit-project-heading" className="client-project-submission">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="client-kicker" aria-live="polite">NEW PROJECT · STEP {step} OF 4</p><h2 id="submit-project-heading" className="mt-2 font-display text-2xl sm:text-3xl">{["","Choose a service","Describe your request","Confirm your details","Review & submit"][step]}</h2></div><p className="text-xs text-muted-foreground">{saved ? "Draft saved" : "Saving draft…"}</p></div>
    <div className="client-form-progress mb-7" aria-label={`Step ${step} of 4`}><span style={{width:`${step/4*100}%`}} /></div>
    <nav aria-label="Order steps" className="mb-6 grid grid-cols-4 gap-2">{(["Service","Brief","Details","Review"] as const).map((label,index)=>{const target=index+1;const complete=step>target;const active=step===target;return <button key={label} type="button" disabled={target>step} onClick={()=>{setError("");setStep(target);}} aria-current={active?"step":undefined} className={`min-w-0 rounded-xl border px-2 py-3 text-left transition ${active?"border-foreground bg-foreground text-background":complete?"border-line bg-muted/60 text-foreground":"border-line bg-background text-muted-foreground disabled:opacity-60"}`}><span className="flex items-center gap-1.5 text-[11px] font-semibold"><span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] ${active?"bg-background text-foreground":complete?"bg-foreground text-background":"bg-muted text-muted-foreground"}`}>{complete?<Check className="h-3 w-3"/>:target}</span><span className="truncate">{label}</span></span><span className="mt-1 hidden text-[10px] opacity-70 sm:block">{active?"Current step":complete?"Completed":"Up next"}</span></button>;})}</nav>
    {selectedService && <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-line bg-muted/30 p-3"><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-muted-foreground">Your selection</p><p className="mt-1 truncate text-sm font-semibold">{selectedService.name}</p></div><button type="button" onClick={()=>{setError("");setStep(1);}} className="shrink-0 rounded-full border border-line bg-background px-3 py-2 text-xs font-semibold">Change</button></div>}
    {step === 1 && <div><div className="mb-4"><div role="group" aria-label="Filter services by department" className="mb-4 flex flex-nowrap gap-2 overflow-x-auto pb-2">{departmentFilters.map(filter => <button key={filter.id} type="button" aria-pressed={department === filter.id} className={`client-filter-chip shrink-0 ${department === filter.id ? "is-active" : ""}`} onClick={() => void navigate({ search: { ...currentSearch, serviceDepartment: filter.id === "all" ? undefined : filter.id }, replace: true, resetScroll: false })}>{filter.label}</button>)}</div><div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-muted-foreground">Choose the closest match. We can confirm the details together.</p><Input value={serviceSearch} onChange={e => setServiceSearch(e.target.value)} placeholder="Search services…" aria-label="Search services" className="h-11 w-full sm:max-w-60"/></div></div><p role="status" className="mb-3 text-xs text-muted-foreground">{services.length} services{selectedService ? ` · Selected: ${selectedService.name}` : ""}</p>{services.length === 0 && <p className="rounded-xl border border-line p-4 text-sm text-muted-foreground">No services match. Try another search or department.</p>}<div className="grid gap-2 sm:grid-cols-2">{services.map(service => { const Icon = serviceIcon(service.department); return <button key={service.slug} type="button" aria-pressed={draft.service_slug === service.slug} onClick={() => { update("service_slug", service.slug); setError(""); }} className={`client-service-choice client-service-choice-compact text-left ${draft.service_slug === service.slug ? "is-selected" : ""}`}><span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><Icon className="h-5 w-5"/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{service.name}</span><span className="mt-1 block text-xs text-muted-foreground">{departmentFilters.find(filter => filter.id === service.department)?.label} Studio</span></span>{draft.service_slug === service.slug && <Check className="h-4 w-4 shrink-0" aria-hidden="true"/>}</button>; })}</div></div>}
    {step === 2 && <div className="space-y-5"><div className="space-y-2"><Label htmlFor="project-title">Project title</Label><Input className={fieldClass} id="project-title" aria-describedby={error || mutation.isError ? "project-form-error" : undefined} autoComplete="off" required minLength={3} maxLength={120} value={draft.title} onChange={e => update("title",e.target.value)} placeholder="e.g. New menu for my café"/></div><div className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><Label htmlFor="project-description">Tell us what you have in mind</Label><button type="button" onClick={() => setShowAi(v => !v)} className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-[var(--admin-accent)]"><Sparkles className="h-4 w-4"/>Not sure what to write? Draft with AI</button></div><Textarea id="project-description" aria-describedby={error ? "project-form-error" : undefined} rows={7} required minLength={15} maxLength={6000} value={draft.description} onChange={e => update("description",e.target.value)} placeholder="What are you trying to achieve? What should we create, and who is it for? Any style you like?"/><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">A few details help us give you a clearer quote.</p><p className="text-xs text-muted-foreground">{draft.description.trim().length < 15 ? "Add a little more detail" : draft.description.trim().length < 100 ? "Good start — a little more detail can help" : "That gives us a useful starting point"} · {draft.description.trim().length} chars</p></div><div className="flex flex-wrap gap-2">{prompts.map(prompt => <button key={prompt} type="button" onClick={() => addPrompt(prompt)} className="client-prompt-chip">+ {prompt}</button>)}</div>{showAi && <div className="client-ai-assistant mt-4 rounded-2xl border border-line p-4"><BriefAssistant /></div>}</div><div className="rounded-2xl border border-dashed border-line p-4"><Label htmlFor="project-reference-file">Reference file (optional)</Label><p className="mt-1 text-xs text-muted-foreground">Add a brief, image, PDF or other reference (up to 20 MB).</p><input id="project-reference-file" type="file" className="mt-3 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-xs file:font-semibold" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.zip,.mp4,.mov,.mp3,.wav" onChange={event => { const file = event.target.files?.[0] ?? null; if (file && (!/\\.(pdf|png|jpe?g|webp|doc|docx|xls|xlsx|zip|mp4|mov|mp3|wav)$/i.test(file.name) || file.size > 20 * 1024 * 1024)) { setError("Reference files must be 20 MB or smaller."); event.target.value = ""; setReferenceFile(null); return; } setError(""); setReferenceFile(file); }} />{referenceFile && <p className="mt-2 text-xs text-muted-foreground">{referenceFile.name} · {(referenceFile.size / 1024 / 1024).toFixed(1)} MB</p>}</div><div className="grid gap-4 sm:grid-cols-2">{serviceQuestions.map(question => <div key={question.key} className="space-y-2"><Label htmlFor={`service-${question.key}`}>{question.label}</Label><Input id={`service-${question.key}`} className={fieldClass} maxLength={240} value={serviceAnswers[question.key] ?? ""} onChange={event => setServiceAnswers(current => ({ ...current, [question.key]: event.target.value }))} placeholder={question.placeholder} /></div>)}</div></div>}
    {step === 3 && <div className="space-y-5"><div className="rounded-2xl border border-line bg-background p-4"><p className="font-semibold">Where should we reach you?</p><p className="mt-1 text-sm text-muted-foreground">We’ll use these details for your quote and project updates.</p></div><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="project-name">Your name</Label><Input className={fieldClass} id="project-name" autoComplete="name" required minLength={2} maxLength={120} value={draft.contact_name} onChange={e => update("contact_name",e.target.value)} placeholder="Full name"/></div><div className="space-y-2"><Label htmlFor="project-email">Contact email</Label><div className="relative"><Input className={`${fieldClass} ${emailLocked ? "pr-10" : ""}`} id="project-email" autoComplete="email" inputMode="email" type="email" readOnly={emailLocked} required maxLength={254} value={draft.contact_email} onChange={e => update("contact_email",e.target.value)} placeholder="you@example.com"/>{emailLocked && <LockKeyhole className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>}</div>{emailLocked && <p className="text-xs text-muted-foreground">From your account</p>}</div><div className="space-y-2"><Label htmlFor="project-phone">M-PESA phone number</Label><Input className={fieldClass} id="project-phone" autoComplete="tel" inputMode="tel" type="tel" required maxLength={20} value={draft.contact_phone} onChange={e => update("contact_phone", e.target.value)} placeholder="07XXXXXXXX" /><p className="text-xs text-muted-foreground">Used only if you choose M-PESA after accepting the quote.</p></div><div className="space-y-2"><Label htmlFor="project-deadline">Preferred deadline (optional)</Label><Input className={fieldClass} id="project-deadline" type="date" min={new Date().toISOString().slice(0,10)} value={deadline} onChange={e => setDeadline(e.target.value)}/></div></div>{creative && <div className="space-y-2"><p className="text-sm font-medium">Payment preference (optional)</p><div className="grid gap-2 sm:grid-cols-3">{paymentPreferences.filter(preference => preference !== "discuss").map(preference => <button key={preference} type="button" aria-pressed={draft.payment_preference===preference} onClick={() => update("payment_preference",paymentPreferenceSchema.parse(preference))} className={`client-service-choice text-left ${draft.payment_preference===preference?"is-selected":""}`}><span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]">{preference === "direct" ? <WalletCards className="h-5 w-5"/> : preference === "upfront" ? <CreditCard className="h-5 w-5"/> : preference === "escrow" ? <ShieldCheck className="h-5 w-5"/> : preference === "upwork" ? <BriefcaseBusiness className="h-5 w-5"/> : <Store className="h-5 w-5"/>}</span><span className="block text-sm font-semibold">{paymentPreferenceLabels[preference]}</span></button>)}</div></div>}</div>}
    {step === 4 && <div className="rounded-2xl border border-line bg-background p-5"><p className="client-kicker">ORDER SUMMARY</p><p className="mt-1 text-sm text-muted-foreground">Check everything before sending. You can go back to change any section.</p><div className="mt-4 divide-y divide-line"><div className="py-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Service</h3><button type="button" onClick={() => setStep(1)} className="text-xs font-semibold text-[var(--admin-accent)]">Edit</button></div><p className="mt-1 text-sm text-muted-foreground">{selectedService?.name}</p></div><div className="py-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Request</h3><button type="button" onClick={() => setStep(2)} className="text-xs font-semibold text-[var(--admin-accent)]">Edit</button></div><p className="mt-1 text-sm font-medium">{draft.title}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{draft.description}</p>{serviceQuestions.filter(question => serviceAnswers[question.key]?.trim()).map(question => <p key={question.key} className="mt-2 text-sm text-muted-foreground"><strong>{question.label}:</strong> {serviceAnswers[question.key]}</p>)}</div><div className="py-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Contact & timing</h3><button type="button" onClick={() => setStep(3)} className="text-xs font-semibold text-[var(--admin-accent)]">Edit</button></div><p className="mt-1 text-sm text-muted-foreground">{draft.contact_name} · {draft.contact_email} · {draft.contact_phone}</p>{deadline && <p className="mt-1 text-sm text-muted-foreground">Preferred deadline: {deadline}</p>}</div></div></div>}
    {(error || mutation.isError) && <p id="project-form-error" role="alert" className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error || (mutation.error instanceof Error ? mutation.error.message : "Your brief could not be sent. Your details are still here — please try again.")}</p>}
    {attachmentNotice && <p role="status" className="mt-3 text-sm text-muted-foreground">{attachmentNotice}</p>}
    {step === 4 && <div className="client-trust-note mt-5 rounded-2xl border border-[var(--admin-accent)] p-4"><p className="font-semibold">No payment is taken when you submit.</p><p className="mt-1 text-sm text-muted-foreground">We’ll review your brief, confirm the scope, quote and delivery plan, then you decide whether to proceed.</p><p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole className="h-3.5 w-3.5"/>Your order is private to you and the studio.</p></div>}
    <div role="group" aria-label="Project form actions" className="client-form-actions flex items-center justify-between gap-3"><Button type="button" variant="outline" size="pill" disabled={step===1 || mutation.isPending} onClick={() => {setError("");setStep(v=>v-1);}}><ChevronLeft className="h-4 w-4"/>Back</Button>{step<4 ? <Button type="button" variant="brand" size="pill" onClick={() => {if(validateStep()) setStep(v=>v+1);}}>Continue <ChevronRight className="h-4 w-4"/></Button> : <Button type="button" variant="brand" size="pill" disabled={mutation.isPending} onClick={send}><Send className="h-4 w-4"/>{mutation.isPending ? "Submitting order…" : "Submit order"}</Button>}</div>
  </section>;
}
