import { useState, type ReactNode, type FormEvent } from "react";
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
import { paymentPreferenceLabels, paymentPreferences } from "@/lib/creative-payments";

function EnquiryField({ id, label, children, errors }: { id: string; label: string; children: ReactNode; errors: Record<string, string> }) {
    return <div className="space-y-2"><Label htmlFor={id}>{label}</Label>{children}{errors[id] && <p id={`${id}-error`} className="text-sm text-foreground" role="alert">{errors[id]}</p>}</div>;
  }

export function EnquiryForm({ service, compact = false, formId }: { service: StudioService; compact?: boolean; formId?: string }) {
  const submit = useServerFn(submitEnquiry);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [fulfilment, setFulfilment] = useState("collection");
  const [platform, setPlatform] = useState(service.slug === "reels-editing" ? "Instagram" : service.slug === "youtube-editing" ? "YouTube" : service.slug === "tiktok-video-editing" ? "TikTok" : "");
  const [result, setResult] = useState<{ id: string; whatsapp: string } | null>(null);
  const d = service.department;
  const accessory = service.slug === "phone-accessories";
  const input = (id: string, label: string, options: { type?: string; defaultValue?: string; maxLength?: number; placeholder?: string; min?: number } = {}) => <EnquiryField errors={errors} id={id} label={label}><Input id={id} name={id} className="h-12 bg-paper" aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-error` : undefined} maxLength={options.maxLength ?? 200} {...options} /></EnquiryField>;
  const area = (id: string, label: string, placeholder?: string) => <EnquiryField errors={errors} id={id} label={label}><Textarea id={id} name={id} rows={4} maxLength={id === "references" ? 1500 : 3000} className="bg-paper" placeholder={placeholder} aria-invalid={!!errors[id]} aria-describedby={errors[id] ? `${id}-error` : undefined} /></EnquiryField>;
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFailure("");
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "");
    const details = d === "printing" ? { product: read("product"), quantity: read("quantity"), size: read("size"), finishing: accessory ? "Not applicable" : read("finishing"), instructions: read("instructions"), fulfilment, deliveryAddress: read("deliveryAddress") } : d === "design" ? { category: read("category"), description: read("description"), style: read("style"), deadline: read("deadline"), references: read("references") } : { videoType: read("videoType"), duration: read("duration"), platform, requirements: read("requirements"), references: read("references"), deadline: read("deadline") };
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
      if (first) document.getElementById(first)?.focus();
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
  if (result) return <div role="status" className="border-t border-line py-10"><Check className="h-8 w-8" /><h3 className="mt-6 font-display text-3xl">Enquiry received.</h3><p className="mt-4 text-muted-foreground">Your {service.name.toLowerCase()} brief and attachments have been saved for Muchera.</p><p className="mt-4 break-all text-xs text-muted-foreground">Reference: {result.id}</p><Button asChild variant="brand" size="xl" className="mt-8 h-auto min-h-14 max-w-full whitespace-normal px-6 py-4"><a href={result.whatsapp} target="_blank" rel="noreferrer"><MessageCircle />Send details on WhatsApp <ArrowUpRight /></a></Button><p className="mt-4 text-sm text-muted-foreground">WhatsApp opens with your brief. Review it and press send; attachments remain with your saved enquiry.</p><Button variant="link" className="mt-4 block px-0" onClick={() => { setResult(null); setFiles([]); }}>Make another enquiry</Button></div>;
  return <form id={formId} onSubmit={send} noValidate aria-label={`${service.name} enquiry`} className={compact ? "creative-enquiry space-y-7" : "space-y-8"}>
    <fieldset disabled={busy} className="space-y-8"><legend className="sr-only">Enquiry details</legend>
      <div className="grid gap-6 sm:grid-cols-2">{input("name", "Your name *", { maxLength: 100, placeholder: "Full name" })}{input("email", "Email address *", { type: "email", maxLength: 255, placeholder: "you@example.com" })}{input("phone", "Phone / WhatsApp *", { type: "tel", maxLength: 30, placeholder: "+254…" })}</div>
      <div className="border-t border-line pt-8"><h3 className="mb-6 font-display text-xl">Your {accessory ? "accessory enquiry" : d === "printing" ? "print order" : "project brief"}</h3><div className="space-y-6">
        {d === "printing" && <>{input("product", "Product *", { defaultValue: service.name })}<div className="grid gap-6 sm:grid-cols-2">{input("quantity", "Quantity *", { type: "number", min: 1, placeholder: "Number of items" })}{input("size", accessory ? "Phone model / compatibility *" : "Size *", { placeholder: accessory ? "e.g. iPhone 15, USB-C, or not applicable" : service.slug === "lamination" ? "A3 or A4" : "e.g. A4, A5 or custom dimensions" })}</div>{!accessory && input("finishing", "Paper type / finishing *", { placeholder: "Your preference, or ask for advice" })}{area("instructions", "Additional instructions")}
          <div><Label>Collection or delivery *</Label><RadioGroup value={fulfilment} onValueChange={setFulfilment} className="mt-4 flex flex-wrap gap-6"><div className="flex items-center gap-2"><RadioGroupItem value="collection" id="collection" /><Label htmlFor="collection">Collection</Label></div><div className="flex items-center gap-2"><RadioGroupItem value="delivery" id="delivery" /><Label htmlFor="delivery">Delivery</Label></div></RadioGroup></div>{fulfilment === "delivery" && input("deliveryAddress", "Delivery address / area *", { maxLength: 500, placeholder: "Location for a delivery quote" })}</>}
        {d === "design" && <>{input("category", "Design category *", { defaultValue: service.name })}{area("description", "Project description *", "Your business, audience and what you need designed")}{input("style", "Preferred style *", { maxLength: 300, placeholder: "Your direction, or help me choose" })}{area("references", "Reference links (optional)", "https://…")}{input("deadline", "Preferred deadline *", { type: "date" })}</>}
        {d === "motion" && <>{input("videoType", "Video type *", { defaultValue: service.name })}{input("duration", "Target video duration *", { placeholder: "e.g. 30 seconds or 10 minutes" })}<EnquiryField errors={errors} id="platform" label="Intended platform *"><Select value={platform} onValueChange={setPlatform}><SelectTrigger id="platform" className="h-12 bg-paper" aria-invalid={!!errors['platform']}><SelectValue placeholder="Select platform" /></SelectTrigger><SelectContent>{["Instagram", "TikTok", "YouTube", "Facebook", "Website", "Multiple platforms", "Other"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select></EnquiryField>{area("requirements", "Editing requirements *", "Story, captions, sound, graphics and export needs")}{area("references", "Reference links (optional)", "https://…")}{input("deadline", "Preferred deadline *", { type: "date" })}</>}
        {d !== "printing" && <div><Label htmlFor="paymentPreference">Payment protection preference</Label><select id="paymentPreference" name="paymentPreference" defaultValue="discuss" className="mt-2 h-12 w-full rounded-md border border-input bg-paper px-3 text-sm">{paymentPreferences.map(preference => <option key={preference} value={preference}>{paymentPreferenceLabels[preference]}</option>)}</select><p className="mt-2 text-xs leading-relaxed text-muted-foreground">A preference only, not a payment. <a href="#payment-protection" className="underline underline-offset-4">Compare the direct 50/50 and external platform terms</a>.</p></div>}
      </div></div>
      <div className="border-t border-line pt-8"><Label htmlFor="files">{d === "printing" ? "Artwork files" : d === "design" ? "Reference images & project files" : "Footage & relevant files"} (optional)</Label><div className="mt-3 border border-dashed border-line bg-paper p-5"><Upload className="mb-3 h-5 w-5 text-muted-foreground" /><Input id="files" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.mp4,.mov,.mp3,.wav" className="h-auto border-0 px-0 shadow-none" aria-invalid={!!errors['files']} onChange={event => { const next = [...files, ...Array.from(event.target.files ?? [])]; const error = validateFiles(next); setErrors(prev => ({ ...prev, files: error ?? "" })); if (!error) setFiles(next); event.target.value = ""; }} /><p className="mt-3 text-xs leading-relaxed text-muted-foreground">Up to 3 files · 10 MB each · 20 MB total. JPG, PNG, WebP, PDF, MP4, MOV, MP3 or WAV. For larger footage, include a shared-file link above.</p></div>{errors['files'] && <p className="mt-2 text-sm" role="alert">{errors['files']}</p>}<ul className="mt-3 space-y-2">{files.map((file, i) => <li key={`${file.name}-${i}`} className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 break-all">{file.name} <span className="text-muted-foreground">({(file.size / 1024 / 1024).toFixed(1)} MB)</span></span><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${file.name}`} title="Remove attachment" onClick={() => setFiles(prev => prev.filter((_, index) => index !== i))}><X /></Button></li>)}</ul></div>
    </fieldset>

    <div className="space-y-4 border-t border-line pt-6">
      <label className="flex items-start gap-3 text-sm leading-relaxed">
        <input id="privacyAcknowledged" type="checkbox" name="privacyAcknowledged" required aria-describedby="privacyAcknowledged-error" className="mt-1 h-4 w-4 accent-current" />
        <span>I have read the <Link to="/privacy" className="underline underline-offset-4">Privacy Policy</Link> and understand how my enquiry information and files will be used to respond to this request. <span className="text-muted-foreground">(Required acknowledgement)</span></span>
      </label>
      {errors['privacyAcknowledged'] && <p id="privacyAcknowledged-error" className="text-sm" role="alert">{errors['privacyAcknowledged']}</p>}
      <label className="flex items-start gap-3 text-sm leading-relaxed">
        <input id="ageConfirmation" type="checkbox" name="ageConfirmation" required aria-describedby="ageConfirmation-error" className="mt-1 h-4 w-4 accent-current" />
        <span>I am 18 or older, or I am a parent/legal guardian submitting or authorising this request on behalf of a person under 18. <span className="text-muted-foreground">(Required)</span></span>
      </label>
      {errors['ageConfirmation'] && <p id="ageConfirmation-error" className="text-sm" role="alert">{errors['ageConfirmation']}</p>}
    </div>
    {failure && <div role="alert" className="border border-line p-4 text-sm">{failure}</div>}
    <p className="text-sm leading-relaxed text-muted-foreground">A quotation request, not a payment or confirmed order. Scope, pricing and {d === "printing" ? "collection or delivery" : "timing"} are agreed with Muchera. Your contact details and files are shared privately with the studio.</p>
    <Button type="submit" variant="brand" size="xl" disabled={busy} className={`w-full sm:w-auto ${compact ? "service-action creative-enquiry-submit" : ""}`}>{busy ? <><Loader2 className="animate-spin" />Saving enquiry…</> : <>Request a Quote <ArrowUpRight /></>}</Button>
  </form>;
}