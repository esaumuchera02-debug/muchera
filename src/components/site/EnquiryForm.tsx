import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Check, Loader2, MessageCircle, Upload, X, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { submitEnquiry } from "@/lib/enquiries.functions";
import { enquirySchema, validateFiles, whatsappEnquiry, type Enquiry } from "@/lib/enquiry-schema";
import type { StudioService } from "@/lib/service-catalog";
import { paymentPreferenceLabels, paymentPreferences } from "@/lib/creative-payments";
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
  const [result, setResult] = useState<{ id: string; whatsapp: string } | null>(null);
  const isWedding = service.slug === "wedding-invitations";
  const [websiteType, setWebsiteType] = useState(initialWebsiteType);
  useEffect(() => { if (initialWebsiteType) setWebsiteType(initialWebsiteType); }, [initialWebsiteType]);
  const d = service.department;
  const isWebDevelopment = service.slug === "website-design-development";
  const accessory = service.slug === "phone-accessories";
  const input = (id: string, label: string, options: { type?: string; defaultValue?: string; maxLength?: number; placeholder?: string; min?: number } = {}) => <EnquiryField errors={errors} id={id} label={label}><Input id={id} name={id} className="h-12 bg-paper" aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-error` : undefined} maxLength={options.maxLength ?? 200} {...options} /></EnquiryField>;
  const area = (id: string, label: string, placeholder?: string) => <EnquiryField errors={errors} id={id} label={label}><Textarea id={id} name={id} rows={4} maxLength={id === "references" ? 1500 : 3000} className="bg-paper" placeholder={placeholder} aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-error` : undefined} /></EnquiryField>;
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFailure("");
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "");
    const details = d === "printing" ? { product: read("product"), quantity: read("quantity"), size: read("size"), finishing: accessory ? "Not applicable" : read("finishing"), instructions: read("instructions"), fulfilment, deliveryAddress: read("deliveryAddress") } : isWebDevelopment ? { website: { websiteType: read("websiteType"), scope: read("scope"), pages: read("pages"), features: form.getAll("websiteFeatures").map(String), designDirection: read("designDirection"), contentStatus: read("contentStatus"), domainHosting: read("domainHosting"), targetLaunchDate: read("targetLaunchDate") }, references: read("references"), projectLinks: read("projectLinks"), packageType, turnaround, paymentPreference } : d === "design" ? { category: read("category"), description: read("description"), style: designStyle, deadline: read("deadline"), references: read("references"), projectLinks: read("projectLinks"), reorderContext, brandAssetsLink: read("brandAssetsLink"), packageType, turnaround, designDeliverables: form.getAll("designDeliverables").map(String), paymentPreference } : { videoType: read("videoType"), duration, format, platform, requirements: read("requirements"), references: "", projectLinks: read("projectLinks"), reorderContext, rawFootageLink: "", addOns: form.getAll("addOns").map(String), packageType, turnaround, deadline: read("deadline"), paymentPreference };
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
      if (first) { const target = document.getElementById(first); target?.scrollIntoView({ behavior: "smooth", block: "center" }); window.setTimeout(() => target?.focus(), 250); }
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
  return <form id={formId} onSubmit={send} noValidate aria-label={`${service.name} enquiry`} className={compact ? "creative-enquiry space-y-7" : "space-y-8"}>

    {reorderContext && <div className="rounded-xl border border-service-accent/30 bg-paper-2 p-3 text-xs text-muted-foreground"><span className="font-semibold text-foreground">Repeat / variation brief:</span> {reorderContext}. We’ll include this reference with your new enquiry.</div>}
    <div id="creative-brief-details" className="scroll-mt-24 rounded-2xl border border-line bg-paper p-5 shadow-sm sm:p-7"><div className="mb-7 flex items-center justify-between gap-3 border-b border-line pb-5"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">01 / Project brief</p><h2 className="mt-1 font-display text-xl sm:text-2xl">Tell us what you have in mind</h2></div><span className="rounded-full bg-paper-2 px-3 py-1.5 text-[10px] font-semibold text-muted-foreground">Project details</span></div><fieldset disabled={busy} className="space-y-8"><legend className="sr-only">Enquiry details</legend>
      <div className="grid gap-6 sm:grid-cols-2">{input("name", "Your name *", { maxLength: 100, placeholder: "Full name", defaultValue: prefill.name })}{input("email", "Email address *", { type: "email", maxLength: 255, placeholder: "you@example.com", defaultValue: prefill.email })}{input("phone", "Phone / WhatsApp *", { type: "tel", maxLength: 30, placeholder: "+254…" })}</div>
      <div className="border-t border-line pt-8"><h3 className="mb-6 font-display text-xl">Your {accessory ? "accessory enquiry" : d === "printing" ? "print order" : "project brief"}</h3><div className="space-y-6">
        {d !== "printing" && <div><Label>Project arrangement</Label><RadioGroup value={packageType} onValueChange={setPackageType} className="mt-3 flex flex-wrap gap-2">{([["single_project","One project"],["multi_asset_pack","A coordinated set"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup></div>}
        {d === "printing" && <>{input("product", "Product *", { defaultValue: service.name })}<div className="grid gap-6 sm:grid-cols-2">{input("quantity", "Quantity *", { type: "number", min: 1, placeholder: "Number of items" })}{input("size", accessory ? "Phone model / compatibility *" : "Size *", { placeholder: accessory ? "e.g. iPhone 15, USB-C, or not applicable" : service.slug === "lamination" ? "A3 or A4" : "e.g. A4, A5 or custom dimensions" })}</div>{!accessory && input("finishing", "Paper type / finishing *", { placeholder: "Your preference, or ask for advice" })}{area("instructions", "Additional instructions")}
          <div><Label>Collection or delivery *</Label><RadioGroup value={fulfilment} onValueChange={setFulfilment} className="mt-4 flex flex-wrap gap-6"><div className="flex items-center gap-2"><RadioGroupItem value="collection" id="collection" /><Label htmlFor="collection">Collection</Label></div><div className="flex items-center gap-2"><RadioGroupItem value="delivery" id="delivery" /><Label htmlFor="delivery">Delivery</Label></div></RadioGroup></div>{fulfilment === "delivery" && input("deliveryAddress", "Delivery address / area *", { maxLength: 500, placeholder: "Location for a delivery quote" })}</>}
        {isWebDevelopment && <><div><Label htmlFor="websiteType">What are we building? *</Label><select id="websiteType" name="websiteType" required value={websiteType} onChange={event => setWebsiteType(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-paper px-3 text-sm"><option value="" disabled>Select a website type</option>{["Business website","Portfolio / personal site","Landing page","Online store / e-commerce","Blog / publication","Web application / client portal","SEO-optimised website","CMS-managed website","Website maintenance & support","Other / not sure"].map(option => <option key={option} value={option}>{option}</option>)}</select>{errors["websiteType"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["websiteType"]}</p>}</div><div><Label>Project scope *</Label><RadioGroup id="scope" name="scope" className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">{([["new","Build a new website"],["redesign","Redesign an existing site"],["improve","Add features / improve a site"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper p-3 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup>{errors["scope"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["scope"]}</p>}</div>{area("pages", "Pages or sections needed *", "e.g. Home, About, Services, Portfolio, Shop, Contact, FAQ. If unsure, describe the content you need.")}<div><Label>Features you may need</Label><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{([["contact_form","Contact / enquiry forms"],["ecommerce","Online store and payments"],["booking","Bookings / appointments"],["accounts","Client accounts / dashboards"],["cms","Blog / content management"],["seo_analytics","SEO and analytics"],["integrations","Third-party integrations"],["multilingual","Multiple languages"]] as const).map(([value,label]) => <label key={value} className="flex items-center gap-2 rounded-xl border border-line p-3 text-xs"><input type="checkbox" name="websiteFeatures" value={value} className="accent-current"/>{label}</label>)}</div></div><div><Label>Design direction *</Label><RadioGroup id="designDirection" name="designDirection" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{["I have a design / reference","Use my existing brand","Collaborate on the design","I need help deciding"].map(option => <label key={option} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper p-3 text-xs"><RadioGroupItem value={option}/>{option}</label>)}</RadioGroup>{errors["designDirection"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["designDirection"]}</p>}</div><div><Label>Content and assets *</Label><RadioGroup id="contentStatus" name="contentStatus" className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">{([["ready","Text and images are ready"],["partial","Some content is ready"],["help","I need help creating content"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper p-3 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup>{errors["contentStatus"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["contentStatus"]}</p>}</div><div><Label>Domain and hosting *</Label><RadioGroup id="domainHosting" name="domainHosting" className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">{([["have","I already have a domain / hosting"],["need","I need domain and hosting guidance"],["unsure","I’m not sure yet"],["handled","Please advise and manage setup"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper p-3 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup>{errors["domainHosting"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["domainHosting"]}</p>}</div><div className="grid gap-4 sm:grid-cols-2"><div><Label>Turnaround expectation</Label><RadioGroup value={turnaround} onValueChange={setTurnaround} className="mt-3 flex flex-wrap gap-2">{([["flexible","Flexible"],["standard","Standard"],["urgent","Urgent"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup></div>{input("targetLaunchDate", "Target launch date *", { type: "date" })}</div><p className="-mt-3 text-xs text-muted-foreground">We’ll confirm feasibility, milestones and the delivery schedule in your written quote.</p></>}
        {d === "design" && !isWebDevelopment && <>{input("category", isWedding ? "Occasion / event *" : "Design category *", { defaultValue: service.name, placeholder: isWedding ? "e.g. Wedding invitation suite" : "What are you creating?" })}{area("description", "Project description *", isWedding ? "Share the occasion, event date, names, invitation wording and the details guests need." : "Tell us what you need designed, who it is for and where it will be used.")}
          <div><Label>Style direction *</Label><RadioGroup id="style" value={designStyle} onValueChange={setDesignStyle} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{(isWedding ? ["Minimal & modern", "Bold & expressive", "Luxury / editorial", "Playful", "Match an existing invitation style", "Help me choose"] : ["Minimal & modern", "Bold & expressive", "Luxury / editorial", "Playful", "Match existing brand", "Help me choose"]).map(option => <label key={option} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper p-3 text-xs"><RadioGroupItem value={option} />{option}</label>)}</RadioGroup>{errors["style"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["style"]}</p>}</div>
          <div><Label>{isWedding ? "Invitation formats / matching pieces" : "Intended use / deliverables (optional)"}</Label><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{(isWedding ? [["print_ready","Print-ready invitation"],["social_formats","Digital invitation"],["mockups","Matching RSVP cards"]] as const : [["print_ready","Print-ready files"],["social_formats","Social media formats"],["editable_sources","Editable source files"],["brand_guidelines","Brand guidelines"],["mockups","Mockups"]] as const).map(([value,label]) => <label key={value} className="flex items-center gap-2 rounded-xl border border-line p-3 text-xs"><input type="checkbox" name="designDeliverables" value={value} className="accent-current"/>{label}</label>)}</div></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Turnaround expectation</Label><RadioGroup value={turnaround} onValueChange={setTurnaround} className="mt-3 flex flex-wrap gap-2">{([["flexible","Flexible"],["standard","Standard"],["urgent","Urgent"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup></div>{input("deadline", isWedding ? "Event date *" : "Target deadline *", { type: "date" })}</div></>}
        {d === "motion" && <>{input("videoType", "Video type *", { defaultValue: service.name })}
          <div><Label>Target video duration *</Label><RadioGroup id="duration" value={duration} onValueChange={setDuration} className="mt-3 flex flex-wrap gap-2">{["15–30s","30–60s","1–3 min","5–10 min","10+ min"].map(option => <label key={option} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={option}/>{option}</label>)}</RadioGroup>{errors["duration"] && <p role="alert" className="mt-2 text-sm text-destructive">{errors["duration"]}</p>}</div>
          <div><Label>Format / aspect ratio</Label><RadioGroup value={format} onValueChange={setFormat} className="mt-3 flex flex-wrap gap-2">{([["9:16","9:16 vertical"],["16:9","16:9 widescreen"],["1:1","1:1 square"],["multiple","Multiple"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup></div>
          <EnquiryField errors={errors} id="platform" label="Intended platform *"><Select value={platform} onValueChange={setPlatform}><SelectTrigger id="platform" className="h-12 bg-paper" aria-invalid={!!errors['platform']}><SelectValue placeholder="Select platform" /></SelectTrigger><SelectContent>{["Instagram", "TikTok", "YouTube", "Facebook", "Website", "Multiple platforms", "Other"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select></EnquiryField><p className="-mt-3 text-xs leading-relaxed text-muted-foreground">The starting price is confirmed after we review the video length, footage and editing scope.</p>{area("requirements", "Editing requirements *", "Story, captions, sound, graphics and export needs")}
          <div><Label>Optional add-ons</Label><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{([["captions","Captions / subtitles"],["music_sound","Music & sound"],["motion_titles","Basic motion titles"],["colour_grading","Colour grading"],["cutdowns","Extra cut-downs"]] as const).map(([value,label]) => <label key={value} className="flex items-center gap-2 rounded-xl border border-line p-3 text-xs"><input type="checkbox" name="addOns" value={value} className="accent-current"/>{label}</label>)}</div></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Turnaround expectation</Label><RadioGroup value={turnaround} onValueChange={setTurnaround} className="mt-3 flex flex-wrap gap-2">{([["flexible","Flexible"],["standard","Standard"],["urgent","Urgent"]] as const).map(([value,label]) => <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs"><RadioGroupItem value={value}/>{label}</label>)}</RadioGroup></div>{input("deadline", "Target deadline *", { type: "date" })}</div></>}
        {d !== "printing" && <EnquiryField errors={errors} id="projectLinks" label={isWedding ? "Reference links (optional)" : d === "motion" ? "Reference / raw footage links (optional)" : "Reference, brand asset or project links (optional)"}><Textarea id="projectLinks" name="projectLinks" rows={3} maxLength={1500} className="bg-paper" placeholder={isWedding ? "Paste links to invitation inspiration, venue details or shared event assets." : d === "motion" ? "Paste a Drive, Dropbox, WeTransfer or Frame.io link to raw footage, music or editing references." : "Paste a Figma, Drive, Dropbox or website link for references, logos, brand assets or working files."}/><p className="text-xs text-muted-foreground">One field is enough. For private files, use view-only links and check that the studio can open them.</p></EnquiryField>}
        {d !== "printing" && <section className="rounded-2xl border border-line bg-paper-2 p-4 sm:p-6" aria-labelledby="payment-choice-heading">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-paper"><ShieldCheck className="h-4 w-4 text-service-accent" /></span>
            <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">Payment preference</p><h4 id="payment-choice-heading" className="mt-1 font-display text-lg font-semibold sm:text-xl">How would you like to pay?</h4><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Choose a preferred arrangement. We’ll confirm the final terms and amount in your quotation.</p></div>
          </div>
          <RadioGroup value={paymentPreference} onValueChange={setPaymentPreference} className="creative-payment-options mt-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto overscroll-x-contain pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-3 sm:gap-3">
            {paymentPreferences.map(preference => {
              const descriptions: Record<string, string> = {
                direct: "50% to start and 50% at the agreed completion stage, paid directly to the studio.",
                upfront: "Pay the full agreed project amount before work begins.",
                discuss: "Confirm the scope, total price and payment schedule in your written quote before deciding.",
                escrow: "Use Escrow.com under its own transaction terms and fees.",
                upwork: "Work and payment are handled through Upwork milestones.",
                fiverr: "Place and manage the order through Fiverr.",
              };
              const selected = paymentPreference === preference;
              return <label key={preference} htmlFor={`payment-${preference}`} className={`grid min-w-[260px] snap-start grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-xl border p-3.5 transition-colors sm:min-w-0 sm:p-4 ${selected ? "border-service-accent bg-paper ring-1 ring-service-accent/20" : "border-line bg-paper"}`}>
                <RadioGroupItem id={`payment-${preference}`} value={preference} className="mt-0.5" />
                <span className="min-w-0"><span className="block text-sm font-semibold leading-snug">{paymentPreferenceLabels[preference]}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{descriptions[preference]}</span></span>
                {selected ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-service-accent" /> : <span aria-hidden="true" className="h-4 w-4" />}
              </label>;
            })}
          </RadioGroup>
          <div className="mt-4 rounded-xl border border-line/70 bg-paper/70 p-3.5">
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-service-accent" /><span><strong className="font-semibold text-foreground">A preference only.</strong> Direct 50/50 and 100% upfront payments are not escrow. Escrow.com, Upwork and Fiverr are independent alternatives with their own fees and terms. No direct M-PESA payment is requested until you approve the written quote.</span></p>
            <a href="#payment-protection" className="ml-6 mt-2 inline-flex text-xs font-medium underline underline-offset-4">View payment terms</a>
          </div>
        </section>}
      </div></div>
      <div className="border-t border-line pt-8"><Label htmlFor="files">{d === "printing" ? "Artwork files" : d === "design" ? "Reference images & project files" : "Footage & relevant files"} (optional)</Label><div className="mt-3 border border-dashed border-line bg-paper p-5"><Upload className="mb-3 h-5 w-5 text-muted-foreground" /><Input id="files" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.mp4,.mov,.mp3,.wav" className="h-auto border-0 px-0 shadow-none" aria-invalid={!!errors['files']} onChange={event => { const next = [...files, ...Array.from(event.target.files ?? [])]; const error = validateFiles(next); setErrors(prev => ({ ...prev, files: error ?? "" })); if (!error) setFiles(next); event.target.value = ""; }} /><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Up to 3 files · 10 MB each · 20 MB total. JPG, PNG, WebP, PDF, MP4, MOV, MP3 or WAV. For larger footage, include a shared-file link above.</p></div>{errors['files'] && <p className="mt-2 text-sm" role="alert">{errors['files']}</p>}<ul className="mt-3 space-y-2">{files.map((file, i) => <li key={`${file.name}-${i}`} className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 break-all">{file.name} <span className="text-muted-foreground">({(file.size / 1024 / 1024).toFixed(1)} MB)</span></span><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${file.name}`} title="Remove attachment" onClick={() => setFiles(prev => prev.filter((_, index) => index !== i))}><X /></Button></li>)}</ul></div>
    </fieldset></div>

    <div className="rounded-2xl border border-line bg-paper p-5 shadow-sm sm:p-7"><div className="mb-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">02 / Review & submit</p><h3 className="mt-1 font-display text-xl">Review and confirm</h3><p className="mt-1 text-xs text-muted-foreground">Check your brief, then confirm the privacy and age/guardian statements before sending.</p></div><div className="space-y-4">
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
    <div className="rounded-xl border border-line bg-paper-2 p-4"><p className="text-sm leading-relaxed text-muted-foreground">A quotation request, not a payment or confirmed order. Scope, pricing and {d === "printing" ? "collection or delivery" : "timing"} are agreed with Muchera. Your contact details and files are shared privately with the studio.</p></div>
    <Button type="submit" variant="brand" size="xl" disabled={busy} className="w-full sm:w-auto">{busy ? <><Loader2 className="animate-spin" />Saving enquiry…</> : <>Request a Quote <ArrowUpRight /></>}</Button>
  </form>;
}