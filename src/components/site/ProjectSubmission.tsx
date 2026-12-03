import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { projectBaseInput, projectDraftKey, projectInput } from "@/lib/projects";
import { submitProject } from "@/lib/projects.functions";
import { serviceCatalog } from "@/lib/service-catalog";
import { paymentPreferenceLabels, paymentPreferenceSchema, paymentPreferences, paymentTerms, type PaymentPreference } from "@/lib/creative-payments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";

export function ProjectSubmission() {
  const [draft, setDraft] = useState({ title: "", description: "", service_slug: "", contact_name: "", contact_email: "", payment_preference: "discuss" as PaymentPreference });
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const submit = useServerFn(submitProject);
  const mutation = useMutation({ mutationFn: submit, onSuccess: async result => {
    sessionStorage.removeItem(projectDraftKey);
    await Promise.all([qc.invalidateQueries({ queryKey: ["projects"] }), qc.invalidateQueries({ queryKey: ["project-live-topics"] })]);
    navigate({ to: "/projects/$project", params: { project: result.id } });
  } });
  useEffect(() => {
    let cached: Partial<typeof draft> = {};
    try {
      const raw = sessionStorage.getItem(projectDraftKey);
      if (raw) {
        const value: unknown = JSON.parse(raw);
        const parsed = projectBaseInput.pick({ title: true, description: true, service_slug: true, payment_preference: true }).safeParse(value);
        if (parsed.success) cached = parsed.data;
      }
    } catch { sessionStorage.removeItem(projectDraftKey); }
    supabase.auth.getUser().then(({ data }) => setDraft(prev => ({ ...prev, ...cached, contact_email: data.user?.email ?? "" })));
  }, []);
  const selectedService = serviceCatalog.find(service => service.slug === draft.service_slug);
  const creative = selectedService && selectedService.department !== "printing";
  return <section id="submit-brief" className="mt-10 border-y border-line py-8" aria-labelledby="submit-project-heading"><h2 id="submit-project-heading" className="font-display text-2xl">Submit a project brief</h2>
    <form className="mt-6 grid gap-5 md:grid-cols-2" onSubmit={e => {
      e.preventDefault(); setError("");
      const parsed = projectInput.safeParse(draft);
      if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your project details."); return; }
      mutation.mutate({ data: parsed.data });
    }}>
      <div className="space-y-2"><Label htmlFor="project-title">Project title</Label><Input id="project-title" required minLength={3} maxLength={120} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Juice bar brand identity" /></div>
      <div className="space-y-2"><Label htmlFor="project-service">Studio service</Label><select id="project-service" required value={draft.service_slug} onChange={e => {
        const service = serviceCatalog.find(item => item.slug === e.target.value);
        setDraft({ ...draft, service_slug: e.target.value, payment_preference: service?.department === "printing" ? "discuss" : draft.payment_preference });
      }} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Select a service</option>{serviceCatalog.filter(s => s.slug !== "phone-accessories").map(s => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="project-name">Your name</Label><Input id="project-name" autoComplete="name" required minLength={2} maxLength={120} value={draft.contact_name} onChange={e => setDraft({ ...draft, contact_name: e.target.value })} /></div>
      <div className="space-y-2"><Label htmlFor="project-email">Contact email</Label><Input id="project-email" autoComplete="email" type="email" required maxLength={254} value={draft.contact_email} onChange={e => setDraft({ ...draft, contact_email: e.target.value })} /></div>
      {creative && <div className="space-y-2 md:col-span-2"><Label htmlFor="project-payment">Payment protection preference</Label><select id="project-payment" value={draft.payment_preference} onChange={e => setDraft({ ...draft, payment_preference: paymentPreferenceSchema.parse(e.target.value) })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">{paymentPreferences.map(preference => <option key={preference} value={preference}>{paymentPreferenceLabels[preference]}</option>)}</select>{draft.payment_preference !== "discuss" && <p className="text-xs leading-relaxed text-muted-foreground">{paymentTerms[draft.payment_preference].summary} Full terms are confirmed in your quote; no payment is taken when you submit this brief.</p>}</div>}
      <div className="space-y-2 md:col-span-2"><Label htmlFor="project-description">Project brief</Label><Textarea id="project-description" rows={7} required minLength={15} maxLength={6000} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} placeholder="Your goals, deliverables, audience and any preferred deadline…" /><p className="text-xs text-muted-foreground">Your submitted brief is saved privately for you and the studio. Scope, pricing and timing are confirmed before work starts.</p></div>
      {(error || mutation.isError) && <p role="alert" className="text-sm text-destructive md:col-span-2">{error || "Your brief could not be submitted. Please try again."}</p>}
      <Button type="submit" variant="brand" size="pill" disabled={mutation.isPending} className="w-fit"><Send />{mutation.isPending ? "Submitting…" : "Submit brief"}</Button>
    </form>
  </section>;
}
