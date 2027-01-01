import { useEffect, useRef, useState, type ReactNode, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Check, Loader2, MessageCircle, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { submitEnquiry } from "@/lib/enquiries.functions";
import { enquirySchema, validateFiles, whatsappEnquiry, type Enquiry } from "@/lib/enquiry-schema";
import type { StudioService } from "@/lib/service-catalog";
import { PaymentPreferenceSelector } from "./PaymentPreferenceSelector";
import { getCreativeServiceConfig } from "@/lib/creative-service-config";
import { paymentPreferenceLabels } from "@/lib/creative-payments";
import { contact } from "@/lib/site";
import { clearBriefDraft, fillBriefFields, loadBriefDraft, readBriefFields, saveBriefDraft, type BriefDraft } from "@/lib/brief-draft";
import { supabase } from "@/integrations/supabase/client";

function EnquiryField({ id, label, children, errors }: { id: string; label: string; children: ReactNode; errors: Record<string, string> }) {
    return <div className="space-y-2"><Label htmlFor={id}>{label}</Label>{children}{errors[id] && <p id={`${id}-error`} className="text-sm text-foreground" role="alert">{errors[id]}</p>}</div>;
  }

export function EnquiryForm({ service, compact = false, formId, initialWebsiteType = "" }: { service: StudioService; compact?: boolean; formId?: string; initialWebsiteType?: string }) {
  const submit = useServerFn(submitEnquiry);
  const [files, setFiles] = useState<File[]>([]);
  const [prefill, setPrefill] = useState({ name: "", email: "" });
  const [packageType, setPackageType] = useState("single_project");
  const [turnaround, setTurnaround] = useState("standard");
  const [designStyle, setDesignStyle] = useState("");
  const [duration, setDuration] = useState("");
  const [format, setFormat] = useState("9:16");
  const [reorderContext, setReorderContext] = useState("");
  useEffect(() => { const params = new URLSearchParams(window.location.search); const id = params.get("reorderFrom"); const title = params.get("projectTitle"); if (id && /^[0-9a-f-]{36}$/i.test(id)) setReorderContext(`Variation of completed project: ${title || "Previous project"} (reference ${id.slice(0,8).toUpperCase()})`); }, []);
  useEffect(() => { let active = true; void supabase.auth.getUser().then(({ data }) => { if (active && data.user) setPrefill({ name: String(data.user.user_metadata?.["full_name"] ?? data.user.user_metadata?.["name"] ?? data.user.user_metadata?.["display_name"] ?? ""), email: data.user.email ?? "" }); }).catch(() => undefined); return () => { active = false; }; }, []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [fulfilment, setFulfilment] = useState("collection");
  const [platform, setPlatform] = useState(service.slug === "reels-editing" ? "Instagram" : service.slug === "youtube-editing" ? "YouTube" : service.slug === "tiktok-video-editing" ? "TikTok" : "");
  const [paymentPreference, setPaymentPreference] = useState("discuss");
  const [activeStep, setActiveStep] = useState(0);
  const [liveSummary, setLiveSummary] = useState({ scope: "", deadline: "", pages: "" });
  const [result, setResult] = useState<{ id: string; whatsapp: string } | null>(null);
  const isWedding = service.slug === "wedding-invitations";
  const creativeConfig = getCreativeServiceConfig(service);
  const [websiteType, setWebsiteType] = useState(initialWebsiteType);
  useEffect(() => { if (initialWebsiteType) setWebsiteType(initialWebsiteType); }, [initialWebsiteType]);
  const d = service.department;
  const isWebDevelopment = service.slug === "website-design-development";
  const accessory = service.slug === "phone-accessories";
  const [webChoices, setWebChoices] = useState({ scope: "", designDirection: "", contentStatus: "", domainHosting: "" });
  const chooseWeb = (name: keyof typeof webChoices) => (value: string) => setWebChoices(current => ({ ...current, [name]: value }));
  const formRef = useRef<HTMLFormElement>(null);
  const edited = useRef(false);
  const [draftReady, setDraftReady] = useState(false);
  const [restored, setRestored] = useState<BriefDraft | null>(null);
  useEffect(() => {
    const draft = loadBriefDraft(service.slug);
    if (draft) {
      const c = draft.choices;
      const apply = (value: string | undefined, set: (next: string) => void) => { if (value !== undefined) set(value); };
      apply(c["packageType"], setPackageType); apply(c["turnaround"], setTurnaround); apply(c["designStyle"], setDesignStyle);
      apply(c["duration"], setDuration); apply(c["format"], setFormat); apply(c["fulfilment"], setFulfilment);
      apply(c["platform"], setPlatform); apply(c["paymentPreference"], setPaymentPreference);
      if (!initialWebsiteType) apply(c["websiteType"], setWebsiteType);
      setWebChoices(current => ({ scope: c["scope"] ?? current.scope, designDirection: c["designDirection"] ?? current.designDirection, contentStatus: c["contentStatus"] ?? current.contentStatus, domainHosting: c["domainHosting"] ?? current.domainHosting }));
      setRestored(draft);
    }
    setDraftReady(true);
  }, [service.slug, initialWebsiteType]);
  // Runs after the restored choices have rendered, so conditional fields exist.
  useEffect(() => { if (restored && formRef.current) fillBriefFields(formRef.current, restored); }, [restored]);
  function storeDraft() {
    if (!draftReady || !edited.current || !formRef.current) return;
    saveBriefDraft(service.slug, { choices: { packageType, turnaround, designStyle, duration, format, fulfilment, platform, paymentPreference, websiteType, ...webChoices }, ...readBriefFields(formRef.current) });
  }
  useEffect(storeDraft, [draftReady, packageType, turnaround, designStyle, duration, format, fulfilment, platform, paymentPreference, websiteType, webChoices]);
  const input = (id: string, label: string, options: { type?: string; defaultValue?: string; maxLength?: number; placeholder?: string; min?: number } = {}) => <EnquiryField errors={errors} id={id} label={label}><Input id={id} name={id} className="h-12 bg-paper" aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-error` : undefined} maxLength={options.maxLength ?? 200} {...options} /></EnquiryField>;
  const area = (id: string, label: string, placeholder?: string) => <EnquiryField errors={errors} id={id} label={label}><Textarea id={id} name={id} rows={4} maxLength={id === "references" ? 1500 : 3000} className="bg-paper" placeholder={placeholder} aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-error` : undefined} /></EnquiryField>;
  const reviewFields = ["name", "email", "phone", "privacyAcknowledged", "ageConfirmation"];
  const directionFields = ["designDirection", "contentStatus", "domainHosting", "style", "designDeliverables", "deadline", "targetLaunchDate", "projectLinks", "files", "paymentPreference", "website"];
  const stepOf = (field: string) => reviewFields.includes(field) ? 2 : directionFields.includes(field) ? 1 : 0;
  const showError = (field: string) => window.setTimeout(() => { const target = document.getElementById(field); target?.scrollIntoView({ behavior: "smooth", block: "center" }); target?.focus(); }, 100);
  function readDetails(form: FormData) {
    const read = (name: string) => String(form.get(name) ?? "");
    return d === "printing" ? { product: read("product"), quantity: read("quantity"), size: read("size"), finishing: accessory ? "Not applicable" : read("finishing"), instructions: read("instructions"), fulfilment, deliveryAddress: read("deliveryAddress") } : isWebDevelopment ? { website: { websiteType: read("websiteType"), scope: read("scope"), pages: read("pages"), features: form.getAll("websiteFeatures").map(String), designDirection: read("designDirection"), contentStatus: read("contentStatus"), domainHosting: read("domainHosting"), targetLaunchDate: read("targetLaunchDate") }, references: read("references"), projectLinks: read("projectLinks"), packageType, turnaround, paymentPreference } : d === "design" ? { category: read("category"), description: read("description"), style: designStyle, deadline: read("deadline"), references: read("references"), projectLinks: read("projectLinks"), reorderContext, brandAssetsLink: read("brandAssetsLink"), packageType, turnaround, designDeliverables: form.getAll("designDeliverables").map(String), paymentPreference } : { videoType: read("videoType"), duration, format, platform, requirements: read("requirements"), style: designStyle, references: "", projectLinks: read("projectLinks"), reorderContext, rawFootageLink: "", addOns: form.getAll("addOns").map(String), packageType, turnaround, deadline: read("deadline"), paymentPreference };
  }
  function continueStep(element: HTMLFormElement) {
    const form = new FormData(element);
    // Contact details belong to step 3, so stand-ins let the other rules run now.
    const parsed = enquirySchema.safeParse({ department: d, serviceSlug: service.slug, name: "Step check", email: "step@example.com", phone: "+254700000000", details: readDetails(form) });
    const next: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) {
      let field = String(issue.path.at(-1));
      // The design brief rule reports one combined issue; point at what is missing.
      if (issue.message === "Complete the design brief.") {
        const missing = [["category", form.get("category")], ["description", form.get("description")], ["style", designStyle], ["deadline", form.get("deadline")]].filter(([, value]) => !String(value ?? "").trim());
        for (const [name] of missing) if (stepOf(String(name)) === activeStep) next[String(name)] ??= "This field is required.";
        continue;
      }
      if (stepOf(field) === activeStep) next[field] ??= issue.message;
    }
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) showError(first); else setActiveStep(activeStep + 1);
  }
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFailure("");
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "");
    const details = readDetails(form);
    const consentError = !form.get("privacyAcknowledged") || !form.get("ageConfirmation");
    const parsed = enquirySchema.safeParse({ department: d, serviceSlug: service.slug, name: read("name"), email: read("email"), phone: read("phone"), details });
    const fileError = validateFiles(files);
    if (!parsed.success || fileError || consentError) {
      const next: Record<string, string> = {};
      if (!parsed.success) for (const issue of parsed.error.issues) { const field = String(issue.path.at(-1)); if (!next[field]) next[field] = issue.message; }
      if (fileError) next['files'] = fileError;
      if (!form.get('privacyAcknowledged')) next['privacyAcknowledged'] = 'Please confirm the privacy notice.';
      if (!form.get('ageConfirmation')) next['ageConfirmation'] = 'Please confirm the age/guardian statement.';
      setErrors(next);
      const first = Object.keys(next)[0];
      if (first) {
        setActiveStep(stepOf(first));
        showError(first);
      }
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const payload = new FormData();
      payload.set("enquiry", JSON.stringify(parsed.data));
      payload.set("privacyAcknowledged", "true");
      payload.set("ageConfirmation", "true");
      for (const file of files) payload.append("files", file);
      const saved = await submit({ data: payload });
      edited.current = false;
      clearBriefDraft(service.slug);
      setRestored(null);
      setResult({ id: saved.id, whatsapp: whatsappEnquiry(parsed.data as Enquiry, saved.filenames, saved.id) });
    } catch (error) { setFailure(error instanceof Error ? error.message : "Your enquiry wasn't saved. Please try again."); }
    finally { setBusy(false); }
  }
  if (result) return <div role="status" className="border-t border-line py-10">
    <Check className="h-8 w-8" />
    <p className="mt-6 text-xs font-semibold uppercase tracking-[.16em] text-service-accent">Brief received · {service.name}</p>
    <h3 className="mt-2 max-w-xl font-display text-3xl">Your project journey starts here.</h3>
    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">Your brief and attachments are safely saved. The Muchera studio will review the request and prepare a written proposal covering scope, price and delivery timing before any work or payment begins.</p>
    <div className="mt-6 rounded-2xl border border-line bg-paper-2 p-5">
      <p className="text-xs font-semibold uppercase tracking-[.12em] text-muted-foreground">Your enquiry reference</p>
      <p className="mt-1 break-all font-mono text-sm">{result.id}</p>
      <div className="mt-5 border-t border-line pt-4">
        <p className="font-semibold">Next: create your client account</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Register using <strong>the same email address</strong> you entered in this brief, then verify it. Once the studio converts your enquiry into a project, your private Muchera workspace will be linked to that account and we'll email you the project link.</p>
        <Button asChild variant="brand" size="xl" className="mt-5 h-auto min-h-12 w-full whitespace-normal px-5 py-3 sm:w-auto"><Link to="/auth" search={{ mode: "up" } as never}>Create your client account <ArrowUpRight /></Link></Button>
        <p className="mt-3 text-xs text-muted-foreground">Already registered? <Link to="/auth" className="font-semibold underline underline-offset-4">Sign in instead</Link>.</p>
      </div>
    </div>
    <Button asChild variant="outline" size="pill" className="mt-5"><a href={result.whatsapp} target="_blank" rel="noreferrer"><MessageCircle />Continue on WhatsApp <ArrowUpRight /></a></Button>
    <p className="mt-2 text-xs text-muted-foreground">WhatsApp is optional. Your original brief and attachments are already saved.</p>
    <Button variant="link" className="mt-4 block px-0" onClick={() => { setResult(null); setFiles([]); }}>Make another enquiry</Button>
  </div>;
  return <form ref={formRef} id={formId} onSubmit={send} onClickCapture={() => { edited.current = true; }} onKeyDownCapture={() => { edited.current = true; }} onChange={event => { edited.current = true; storeDraft(); const data = new FormData(event.currentTarget); setLiveSummary({ scope: String(data.get("category") ?? data.get("videoType") ?? data.get("websiteType") ?? ""), deadline: String(data.get("deadline") ?? data.get("targetLaunchDate") ?? ""), pages: String(data.get("pages") ?? "") }); }} noValidate aria-label={`${service.name} enquiry`} className={`${compact ? "creative-enquiry space-y-7" : "space-y-8"} pb-24 sm:pb-0`}>

    {restored && <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper-2 p-3 text-xs text-muted-foreground"><span>We restored your unsent brief. Add your contact details and any files again.</span><button type="button" className="font-semibold text-foreground underline underline-offset-4" onClick={() => { edited.current = false; clearBriefDraft(service.slug); window.location.reload(); }}>Start again</button></div>}
    {reorderContext && <div className="rounded-xl border border-service-accent/30 bg-paper-2 p-3 text-xs text-muted-foreground"><span className="font-semibold text-foreground">Repeat / variation brief:</span> {reorderContext}. We’ll include this reference with your new enquiry.</div>}
    <nav aria-label="Enquiry steps" className="grid grid-cols-3 gap-2 rounded-2xl border border-line bg-paper p-2">
      {[["Scope & details", "01"], ["Style, timing & files", "02"], ["Review & submit", "03"]].map(([label, number], index) => <button key={number} type="button" onClick={() => setActiveStep(index)} aria-current={activeStep === index ? "step" : undefined} className={`min-w-0 rounded-xl px-2 py-3 text-left transition-colors ${activeStep === index ? "bg-foreground text-background" : "bg-paper-2 text-muted-foreground hover:text-foreground"}`}><span className="block text-[10px] font-semibold opacity-70">{number}</span><span className="mt-1 block text-[11px] font-semibold leading-tight sm:text-sm">{label}</span></button>)}
    </nav>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
    <div className="min-w-0 space-y-4">
    <div id="creative-brief-details" className="scroll-mt-24 rounded-2xl border border-line bg-paper p-5 shadow-sm sm:p-7"><div className="mb-7 flex items-center justify-between gap-3 border-b border-line pb-5"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">0{activeStep + 1} / {activeStep === 2 ? "Your details" : "Project brief"}</p><h2 className="mt-1 font-display text-xl sm:text-2xl">Tell us what you have in mind</h2></div><span className="rounded-full bg-paper-2 px-3 py-1.5 text-[10px] font-semibold text-muted-foreground">Project details</span></div><fieldset disabled={busy} className="space-y-8"><legend className="sr-only">Enquiry details</legend>
      <div hidden={activeStep !== 2} className="grid gap-6 sm:grid-cols-2">{input("name", "Your name *", { maxLength: 100, placeholder: "Full name", defaultValue: prefill.name })}{input("email", "Email address *", { type: "email", maxLength: 255, placeholder: "you@example.com", defaultValue: prefill.email })}{input("phone", "Phone / WhatsApp *", { type: "tel", maxLength: 30, placeholder: "+254…" })}</div>
      <div hidden={activeStep === 2}><h3 hidden={activeStep !== 0} className="mb-6 font-display text-xl">Your {accessory ? "accessory enquiry" : d === "printing" ? "print order" : "project brief"}</h3><div className="space-y-6">
        {d !== "printing" && <div hidden={activeStep !== 0}><Label>Project arrangement</Label><RadioGroup value={packageType} onValueChange={setPackageType} className="mt-3 flex flex-wrap gap-2">{([["single_project","One project"],["multi_asset_pack","A coordinated set"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup></div>}
        {d === "printing" && <><div hidden={activeStep !== 0} className="space-y-6">{input("product", "Product *", { defaultValue: service.name })}<div className="grid gap-6 sm:grid-cols-2">{input("quantity", "Quantity *", { type: "number", min: 1, placeholder: "Number of items" })}{input("size", accessory ? "Phone model / compatibility *" : "Size *", { placeholder: accessory ? "e.g. iPhone 15, USB-C, or not applicable" : service.slug === "lamination" ? "A3 or A4" : "e.g. A4, A5 or custom dimensions" })}</div>{!accessory && input("finishing", "Paper type / finishing *", { placeholder: "Your preference, or ask for advice" })}{area("instructions", "Additional instructions")}
          <div><Label>Collection or delivery *</Label><RadioGroup value={fulfilment} onValueChange={setFulfilment} className="mt-4 flex flex-wrap gap-6"><div className="flex items-center gap-2"><RadioGroupItem value="collection" id="collection" /><Label htmlFor="collection">Collection</Label></div><div className="flex items-center gap-2"><RadioGroupItem value="delivery" id="delivery" /><Label htmlFor="delivery">Delivery</Label></div></RadioGroup></div>{fulfilment === "delivery" && input("deliveryAddress", "Delivery address / area *", { maxLength: 500, placeholder: "Location for a delivery quote" })}</div></>}
        {isWebDevelopment && <><div hidden={activeStep !== 0} className="space-y-6"><div><Label htmlFor="websiteType">What are we building? *</Label><select id="websiteType" name="websiteType" required value={websiteType} onChange={event => setWebsiteType(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-paper px-3 text-sm"><option value="" disabled>Select a website type</option>{["Business website","Portfolio / personal site","Landing page","Online store / e-commerce","Blog / publication","Web application / client portal","SEO-optimised website","CMS-managed website","Website maintenance & support","Other / not sure"].map(option => <option key={option} value={option}>{option}</option>)}</select>{errors["websiteType"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["websiteType"]}</p>}</div><div><Label>Project scope *</Label><RadioGroup id="scope" name="scope" value={webChoices.scope} onValueChange={chooseWeb("scope")} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">{([["new","Build a new website"],["redesign","Redesign an existing site"],["improve","Add features / improve a site"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper p-3 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup>{errors["scope"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["scope"]}</p>}</div>{area("pages", "Pages or sections needed *", "e.g. Home, About, Services, Portfolio, Shop, Contact, FAQ. If unsure, describe the content you need.")}<div><Label>Features you may need</Label><div className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{([["contact_form","Contact / enquiry forms"],["ecommerce","Online store and payments"],["booking","Bookings / appointments"],["accounts","Client accounts / dashboards"],["cms","Blog / content management"],["seo_analytics","SEO and analytics"],["integrations","Third-party integrations"],["multilingual","Multiple languages"]] as const).map(([value,label]) => <label key={value} className="flex items-center gap-2 rounded-xl border border-line p-3 text-xs"><input type="checkbox" name="websiteFeatures" value={value} className="accent-current"/>{label}</label>)}</div></div></div><div hidden={activeStep !== 1} className="space-y-6"><div><Label>Design direction *</Label><RadioGroup id="designDirection" name="designDirection" value={webChoices.designDirection} onValueChange={chooseWeb("designDirection")} className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{["I have a design / reference","Use my existing brand","Collaborate on the design","I need help deciding"].map(option => <label key={option} className="flex w-full min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-line bg-paper p-3 text-sm leading-snug transition-colors has-[:checked]:border-service-accent has-[:checked]:bg-paper-2"><RadioGroupItem value={option} className="mt-0.5 shrink-0"/><span className="min-w-0 flex-1 whitespace-normal break-normal [overflow-wrap:normal] [word-break:normal]">{option}</span></label>)}</RadioGroup>{errors["designDirection"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["designDirection"]}</p>}</div><div><Label>Content and assets *</Label><RadioGroup id="contentStatus" name="contentStatus" value={webChoices.contentStatus} onValueChange={chooseWeb("contentStatus")} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">{([["ready","Text and images are ready"],["partial","Some content is ready"],["help","I need help creating content"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper p-3 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup>{errors["contentStatus"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["contentStatus"]}</p>}</div><div><Label>Domain and hosting *</Label><RadioGroup id="domainHosting" name="domainHosting" value={webChoices.domainHosting} onValueChange={chooseWeb("domainHosting")} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">{([["have","I already have a domain / hosting"],["need","I need domain and hosting guidance"],["unsure","I’m not sure yet"],["handled","Please advise and manage setup"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper p-3 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup>{errors["domainHosting"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["domainHosting"]}</p>}</div><div hidden={activeStep !== 1} className="grid gap-4 sm:grid-cols-2"><div><Label>Turnaround expectation</Label><RadioGroup value={turnaround} onValueChange={setTurnaround} className="mt-3 flex flex-wrap gap-2">{([["flexible","Flexible"],["standard","Standard"],["urgent","Urgent"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup></div>{input("targetLaunchDate", creativeConfig.deadlineLabel, { type: "date" })}</div><p className="-mt-3 text-xs text-muted-foreground">We’ll confirm feasibility, milestones and the delivery schedule in your written quote.</p></div></>}
        {d === "design" && !isWebDevelopment && <><div hidden={activeStep !== 0} className="space-y-6">{input("category", isWedding ? creativeConfig.scopeLabel : "Design category *", { defaultValue: isWedding ? "" : service.name, placeholder: isWedding ? creativeConfig.scopePlaceholder : "What are you creating?" })}{area("description", "Project description *", creativeConfig.descriptionPlaceholder)}</div>
          <div hidden={activeStep !== 1} className="space-y-6"><div><Label>Style direction *</Label><RadioGroup id="style" value={designStyle} onValueChange={setDesignStyle} className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{creativeConfig.styles.map(option => <label key={option} className="flex w-full min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-line bg-paper p-3 text-sm leading-snug transition-colors has-[:checked]:border-service-accent has-[:checked]:bg-paper-2"><RadioGroupItem value={option} className="mt-0.5 shrink-0"/><span className="min-w-0 flex-1 whitespace-normal break-normal [overflow-wrap:normal] [word-break:normal]">{option}</span></label>)}</RadioGroup>{errors["style"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["style"]}</p>}</div>
          <div hidden={activeStep !== 1}><Label>{isWedding ? "Invitation formats / matching pieces" : "Intended use / deliverables (optional)"}</Label><div className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{creativeConfig.deliverables.map(([value,label]) => <label key={value} className="flex items-center gap-2 rounded-xl border border-line p-3 text-xs"><input type="checkbox" name="designDeliverables" value={value} className="accent-current"/>{label}</label>)}</div></div>
          <div hidden={activeStep !== 1} className="grid gap-4 sm:grid-cols-2"><div><Label>Turnaround expectation</Label><RadioGroup value={turnaround} onValueChange={setTurnaround} className="mt-3 flex flex-wrap gap-2">{([["flexible","Flexible"],["standard","Standard"],["urgent","Urgent"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup></div>{input("deadline", creativeConfig.deadlineLabel, { type: "date" })}</div></div></>}
        {d === "motion" && <><div hidden={activeStep !== 0} className="space-y-6">{input("videoType", "Video type *", { defaultValue: service.name })}
          <div><Label>Target video duration *</Label><RadioGroup id="duration" value={duration} onValueChange={setDuration} className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{creativeConfig.durations.map(option => <label key={option} className="flex min-w-0 min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper p-3 text-sm leading-snug transition-colors has-[:checked]:border-service-accent has-[:checked]:bg-paper-2"><RadioGroupItem value={option} className="shrink-0"/><span className="min-w-0 flex-1 whitespace-normal break-normal [overflow-wrap:normal] [word-break:normal]">{option}</span></label>)}</RadioGroup>{errors["duration"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["duration"]}</p>}</div>
          <div><Label>Format / aspect ratio</Label><RadioGroup value={format} onValueChange={setFormat} className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">{creativeConfig.aspectRatios.map(([value,label]) => <label key={value} className="flex w-full min-w-0 min-h-14 cursor-pointer items-start gap-3 rounded-xl border border-line bg-paper p-3 text-sm leading-snug transition-colors has-[:checked]:border-service-accent has-[:checked]:bg-paper-2"><RadioGroupItem value={value} className="mt-0.5 shrink-0"/><span className="min-w-0 flex-1 whitespace-normal break-normal [overflow-wrap:normal] [word-break:normal]">{label}</span></label>)}</RadioGroup></div>
          <EnquiryField errors={errors} id="platform" label="Intended platform *"><Select value={platform} onValueChange={setPlatform}><SelectTrigger id="platform" className="h-12 bg-paper" aria-invalid={!!errors['platform']}><SelectValue placeholder="Select platform" /></SelectTrigger><SelectContent>{["Instagram", "TikTok", "YouTube", "Facebook", "Website", "Multiple platforms", "Other"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select></EnquiryField><p className="-mt-3 text-xs leading-relaxed text-muted-foreground">Video length directly affects the editing scope and quote. We confirm the price after reviewing the duration, footage and finishing requirements.</p>{area("requirements", "Editing requirements *", "Story, captions, sound, graphics and export needs")}</div>
          <div hidden={activeStep !== 1} className="space-y-6"><div><Label>Editing style / visual direction</Label><RadioGroup value={designStyle} onValueChange={setDesignStyle} className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{creativeConfig.styles.map(option => <label key={option} className="flex w-full min-w-0 min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-line bg-paper p-3 text-sm leading-snug transition-colors has-[:checked]:border-service-accent has-[:checked]:bg-paper-2"><RadioGroupItem value={option} className="mt-0.5 shrink-0"/><span className="min-w-0 flex-1 whitespace-normal break-normal [overflow-wrap:normal] [word-break:normal]">{option}</span></label>)}</RadioGroup></div><div><Label>Optional add-ons</Label><div className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{([["captions","Captions / subtitles"],["music_sound","Music & sound"],["motion_titles","Basic motion titles"],["colour_grading","Colour grading"],["cutdowns","Extra cut-downs"]] as const).map(([value,label]) => <label key={value} className="flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-line bg-paper p-3 text-sm leading-snug"><input type="checkbox" name="addOns" value={value} className="mt-0.5 shrink-0 accent-current"/><span className="min-w-0 flex-1 whitespace-normal break-normal [overflow-wrap:normal] [word-break:normal]">{label}</span></label>)}</div></div>
          <div hidden={activeStep !== 1} className="grid gap-4 sm:grid-cols-2"><div><Label>Turnaround expectation</Label><RadioGroup value={turnaround} onValueChange={setTurnaround} className="mt-3 flex flex-wrap gap-2">{([["flexible","Flexible"],["standard","Standard"],["urgent","Urgent"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup></div>{input("deadline", creativeConfig.deadlineLabel, { type: "date" })}</div></div></>}
        {d !== "printing" && <div hidden={activeStep !== 1} className="space-y-6">
          <EnquiryField errors={errors} id="projectLinks" label={creativeConfig.linksLabel}><Textarea id="projectLinks" name="projectLinks" rows={3} maxLength={1500} className="bg-paper" placeholder={creativeConfig.linksPlaceholder}/><p className="text-xs text-muted-foreground">One field is enough. For private files, use view-only links and check that the studio can open them.</p></EnquiryField>
          <PaymentPreferenceSelector value={paymentPreference} onValueChange={setPaymentPreference} />
        </div>}
      </div></div>
      <div hidden={activeStep !== 1} className="border-t border-line pt-8"><Label htmlFor="files">{d === "printing" ? "Artwork files" : d === "design" ? "Reference images & project files" : "Footage & relevant files"} (optional)</Label><div className="mt-3 border border-dashed border-line bg-paper p-5"><Upload className="mb-3 h-5 w-5 text-muted-foreground" /><Input id="files" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.mp4,.mov,.mp3,.wav" className="h-auto border-0 px-0 shadow-none" aria-invalid={!!errors['files']} onChange={event => { const next = [...files, ...Array.from(event.target.files ?? [])]; const error = validateFiles(next); setErrors(prev => ({ ...prev, files: error ?? "" })); if (!error) setFiles(next); event.target.value = ""; }} /><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Up to 3 files · 10 MB each · 20 MB total. JPG, PNG, WebP, PDF, MP4, MOV, MP3 or WAV. For larger footage, include a shared-file link above.</p></div>{errors['files'] && <p className="mt-2 text-sm" role="alert">{errors['files']}</p>}<ul className="mt-3 space-y-2">{files.map((file, i) => <li key={`${file.name}-${i}`} className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 break-all">{file.name} <span className="text-muted-foreground">({(file.size / 1024 / 1024).toFixed(1)} MB)</span></span><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${file.name}`} title="Remove attachment" onClick={() => setFiles(prev => prev.filter((_, index) => index !== i))}><X /></Button></li>)}</ul></div>
    </fieldset></div>

    <div hidden={activeStep !== 2} className="rounded-2xl border border-line bg-paper p-5 shadow-sm sm:p-7"><div className="mb-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">03 / Review & submit</p><h3 className="mt-1 font-display text-xl">Review and confirm</h3><p className="mt-1 text-xs text-muted-foreground">Check your brief, then confirm the privacy and age/guardian statements before sending.</p></div><div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-paper-2 p-3"><p className="text-xs text-muted-foreground">Prefer to discuss your brief first?</p><a href={`${contact.whatsapp}?text=${encodeURIComponent(`Hello Muchera, I would like to discuss a quote for ${service.name}.`)}`} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-service-accent underline underline-offset-4">WhatsApp instead <MessageCircle className="h-3.5 w-3.5" /></a></div><div className="space-y-4">
      <label className="flex items-start gap-3 text-sm leading-relaxed">
        <input id="privacyAcknowledged" type="checkbox" name="privacyAcknowledged" required aria-describedby="privacyAcknowledged-error" className="mt-1 h-4 w-4 accent-current" />
        <span>I have read the <Link to="/privacy" className="underline underline-offset-4">Privacy Policy</Link> and agree to the use of my details and files to respond to this enquiry.</span>
      </label>
      {errors['privacyAcknowledged'] && <p id="privacyAcknowledged-error" className="text-sm" role="alert">{errors['privacyAcknowledged']}</p>}
      <label className="flex items-start gap-3 text-sm leading-relaxed">
        <input id="ageConfirmation" type="checkbox" name="ageConfirmation" required aria-describedby="ageConfirmation-error" className="mt-1 h-4 w-4 accent-current" />
        <span>I am 18 or older, or a parent / legal guardian submitting or authorising this request.</span>
      </label>
      {errors['ageConfirmation'] && <p id="ageConfirmation-error" className="text-sm" role="alert">{errors['ageConfirmation']}</p>}
    </div></div>
    {failure && <div role="alert" className="border border-line p-4 text-sm">{failure}</div>}
    <div className="rounded-xl border border-line bg-paper-2 p-4"><p className="text-sm leading-relaxed text-muted-foreground">A quotation request, not a payment or confirmed order. Scope, pricing and {d === "printing" ? "collection or delivery" : "timing"} are agreed with Muchera. Your contact details and files are shared privately with the studio.</p><p className="mt-2 text-xs text-muted-foreground">Your unsent brief is saved on this device for 7 days. Contact details and files are not saved.</p></div>
    </div>
    <aside className="hidden h-fit rounded-2xl border border-line bg-paper-2 p-4 lg:sticky lg:top-24 lg:block"><p className="text-[10px] font-bold uppercase tracking-[.15em] text-muted-foreground">Live brief preview</p><h3 className="mt-2 font-display text-lg">{service.name}</h3><dl className="mt-4 space-y-3 text-xs"><div><dt className="text-muted-foreground">Scope</dt><dd className="mt-0.5 font-semibold">{liveSummary.scope || "Not added yet"}</dd></div>{liveSummary.pages && <div><dt className="text-muted-foreground">Pages / sections</dt><dd className="mt-0.5 font-semibold">{liveSummary.pages}</dd></div>}{d !== "printing" && designStyle && <div><dt className="text-muted-foreground">Visual direction</dt><dd className="mt-0.5 font-semibold">{designStyle}</dd></div>}{d === "motion" && <><div><dt className="text-muted-foreground">Duration</dt><dd className="mt-0.5 font-semibold">{duration || "Not selected"}</dd></div><div><dt className="text-muted-foreground">Aspect ratio</dt><dd className="mt-0.5 font-semibold">{format}</dd></div></>}<div><dt className="text-muted-foreground">Turnaround</dt><dd className="mt-0.5 font-semibold">{turnaround}</dd></div><div><dt className="text-muted-foreground">Payment</dt><dd className="mt-0.5 font-semibold">{paymentPreferenceLabels[paymentPreference as keyof typeof paymentPreferenceLabels] ?? "Discuss after quote"}</dd></div>{liveSummary.deadline && <div><dt className="text-muted-foreground">{isWedding ? "Event date" : "Deadline"}</dt><dd className="mt-0.5 font-semibold">{liveSummary.deadline}</dd></div>}</dl><div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">{[0,1,2].map(index => <button key={index} type="button" onClick={() => setActiveStep(index)} className="text-[11px] font-semibold underline underline-offset-4">Edit {index + 1}</button>)}</div></aside>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:sticky sm:bottom-4 sm:mt-5 sm:flex sm:justify-end sm:rounded-2xl sm:border sm:p-3 sm:pb-3 sm:shadow-sm">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 sm:mx-0 sm:w-auto"><div className="min-w-0 sm:hidden"><p className="truncate text-[11px] font-semibold">{service.name}</p><p className="truncate text-[10px] text-muted-foreground">{liveSummary.scope || "Your project brief"}</p></div>
        <Button type="button" variant="outline" disabled={activeStep === 0 || busy} onClick={() => setActiveStep(step => Math.max(0, step - 1))} className={activeStep === 0 ? "invisible" : ""}>Back</Button>
        {activeStep < 2 ? <Button key="continue" type="button" variant="brand" onClick={event => continueStep(event.currentTarget.form!)}>Continue <ArrowUpRight /></Button> : <Button key="submit" type="submit" variant="brand" size="xl" disabled={busy}>{busy ? <><Loader2 className="animate-spin" />Saving enquiry…</> : <>Request a Quote <ArrowUpRight /></>}</Button>}
      </div>
    </div>
  </form>;
}