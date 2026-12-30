import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Clapperboard, Globe2, Palette, Printer, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { serviceCatalog } from "@/lib/service-catalog";
import { projectDraftKey } from "@/lib/projects";
import { pageHead } from "@/lib/seo";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/start-project")({
  staticData: { sitemap: true },
  head: () => pageHead("/start-project", "Start a Project | MUCHERA ORIGIN", "Choose a creative service and tell MUCHERA ORIGIN what you are planning. Browse options before signing in to submit a private project brief."),
  component: StartProjectPage,
});

const disciplines = [
  { id: "design", label: "Design", detail: "Brand identity, graphics and websites", icon: Palette },
  { id: "printing", label: "Printing", detail: "Documents, business print and large format", icon: Printer },
  { id: "motion", label: "Motion", detail: "Reels, video editing and motion graphics", icon: Clapperboard },
  { id: "website", label: "Website", detail: "Website design and development", icon: Globe2 },
] as const;

function StartProjectPage() {
  const navigate = useNavigate();
  const [discipline, setDiscipline] = useState("design");
  const [serviceSlug, setServiceSlug] = useState("");
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [scope, setScope] = useState("");
  const [deadline, setDeadline] = useState("");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [authStatus, setAuthStatus] = useState<"loading" | "signed-in" | "signed-out">("loading");

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setAuthStatus(data.session ? "signed-in" : "signed-out");
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setAuthStatus(session ? "signed-in" : "signed-out");
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  const services = useMemo(() => serviceCatalog.filter(service => service.slug !== "phone-accessories" && (
    discipline === "website" ? service.slug === "website-design-development" :
    discipline === "design" ? service.department === "design" && service.slug !== "website-design-development" :
    service.department === discipline
  )), [discipline]);
  const selected = serviceCatalog.find(service => service.slug === serviceSlug);

  function chooseDiscipline(value: string) {
    setDiscipline(value);
    setServiceSlug("");
    setStep(1);
    setError("");
  }

  function nextStep() {
    setError("");
    if (step === 1 && !selected) return setError("Choose the service that best matches what you need.");
    if (step === 1 && selected?.department === "printing") {
      window.location.assign("/services/printing/" + selected.slug);
      return;
    }
    if (step === 2) {
      if (title.trim().length < 3) return setError("Add a short project title.");
      if (scope.trim().length < 15) return setError("Tell us a little more about what you need (at least 15 characters).");
      if (reference.trim() && !/^https?:\/\//i.test(reference.trim())) return setError("Add a complete reference link starting with https://, or leave it blank.");
    }
    setStep(value => Math.min(3, value + 1));
  }

  function continueToSubmission() {
    if (!selected) return;
    if (selected.department === "printing") {
      window.location.assign("/services/printing/" + selected.slug);
      return;
    }
    const description = [scope.trim(), deadline ? "Preferred deadline: " + deadline : "", reference.trim() ? "Reference link: " + reference.trim() : ""].filter(Boolean).join("\n\n");
    try {
      sessionStorage.setItem(projectDraftKey, JSON.stringify({ title: title.trim().slice(0, 120), description: description.slice(0, 6000), service_slug: selected.slug }));
    } catch {
      setError("Your browser could not save this draft. Please enable session storage and try again.");
      return;
    }
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) await navigate({ to: "/projects", search: { tab: "new" } });
      else window.location.assign("/auth?next=project");
    })();
  }

  return <main className="container-x min-h-[70svh] py-10 pb-24 sm:py-16">
    <div className="mx-auto max-w-5xl">
      <Link to="/services" className="inline-flex min-h-10 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Explore services</Link>
      <header className="mt-8 max-w-3xl">
        <p className="client-kicker">MUCHERA ORIGIN · PROJECT STARTER</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight sm:text-6xl">Let's give your idea a starting point.</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">Choose what you need, share a few details and we'll guide you to the right next step. You can explore everything before creating an account.</p>
      </header>
      <div className="mt-9 rounded-3xl border border-line bg-card p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Step {step} of {discipline === "printing" ? 1 : 3}</p><h2 className="mt-1 font-display text-2xl sm:text-3xl">{["", "What are we creating?", "A few project details", "Your project summary"][step]}</h2></div>
          <span className="rounded-full border border-line px-3 py-1.5 text-xs text-muted-foreground">{["", "Choose a service", "Tell us more", "Ready for next step"][step]}</span>
        </div>
        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-[var(--admin-accent)] transition-all duration-300" style={{ width: (step / (discipline === "printing" ? 1 : 3) * 100) + "%" }} /></div>
        {step === 1 && <div className="mt-7 space-y-7">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {disciplines.map(({ id, label, detail, icon: Icon }) => <button key={id} type="button" onClick={() => chooseDiscipline(id)} aria-pressed={discipline === id} className={"rounded-2xl border p-4 text-left transition-all " + (discipline === id ? "border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] shadow-sm" : "border-line bg-background hover:border-foreground/30")}>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-muted"><Icon className="h-5 w-5" /></span><span className="mt-3 block font-semibold">{label}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{detail}</span>
            </button>)}
          </div>
          <div><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Choose a service</h3><span className="text-xs text-muted-foreground">{services.length} options</span></div>
            <div className="grid gap-2 sm:grid-cols-2">
              {services.map(service => <button key={service.slug} type="button" onClick={() => { setServiceSlug(service.slug); setError(""); }} aria-pressed={serviceSlug === service.slug} className={"flex min-h-16 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors " + (serviceSlug === service.slug ? "border-[var(--admin-accent)] bg-[var(--admin-accent-soft)]" : "border-line hover:bg-muted/40")}><span className="min-w-0"><span className="block text-sm font-semibold">{service.name}</span><span className="mt-1 block text-xs text-muted-foreground">{service.description}</span></span>{serviceSlug === service.slug && <Check className="h-5 w-5 shrink-0 text-[var(--admin-accent)]" />}</button>)}
            </div>
          </div>
        </div>}
        {step === 2 && <div className="mt-7 grid gap-5 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="starter-title">What should we call this project?</Label><Input id="starter-title" value={title} onChange={event => setTitle(event.target.value)} maxLength={120} placeholder="e.g. New brand identity for my business" className="h-12" /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="starter-scope">What do you need us to create?</Label><Textarea id="starter-scope" value={scope} onChange={event => setScope(event.target.value)} rows={6} maxLength={5500} placeholder="Tell us about the idea, what you need delivered, who it is for and any important requirements…" /><p className="text-xs text-muted-foreground">{scope.length}/5500 characters · A few sentences are enough to get started.</p></div>
          <div className="space-y-2"><Label htmlFor="starter-deadline">When do you need it? (optional)</Label><Input id="starter-deadline" type="date" min={new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" })} value={deadline} onChange={event => setDeadline(event.target.value)} className="h-12" /></div>
          <div className="space-y-2"><Label htmlFor="starter-reference">Reference link (optional)</Label><Input id="starter-reference" type="url" value={reference} onChange={event => setReference(event.target.value)} placeholder="https://…" className="h-12" /><p className="text-xs text-muted-foreground">Add a link to inspiration, a brief or shared files.</p></div>
          <p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">You can attach files in your private project workspace after signing in. Don't include passwords or sensitive personal information in a reference link.</p>
        </div>}
        {step === 3 && <div className="mt-7 rounded-2xl border border-line bg-background p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">Your starting brief</p>
          <div className="mt-5 divide-y divide-line">
            <div className="py-4"><p className="text-xs text-muted-foreground">Service</p><p className="mt-1 font-semibold">{selected?.name}</p></div>
            <div className="py-4"><p className="text-xs text-muted-foreground">Project</p><p className="mt-1 font-semibold">{title}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{scope}</p></div>
            <div className="grid gap-4 py-4 sm:grid-cols-2"><div><p className="text-xs text-muted-foreground">Preferred deadline</p><p className="mt-1 text-sm">{deadline || "Not specified"}</p></div><div><p className="text-xs text-muted-foreground">Reference link</p>{reference ? <a className="mt-1 block break-all text-sm underline" href={reference} target="_blank" rel="noreferrer">{reference}</a> : <p className="mt-1 text-sm">Not provided</p>}</div></div>
          </div>
          <div className="mt-4 rounded-xl bg-muted/50 p-4"><p className="text-sm font-semibold">What happens next?</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{selected?.department === "printing" ? "We'll take you to the selected print service, where you can configure your order and continue to checkout." : "Your brief will be saved and you'll be asked to sign in or create a free account before submitting it privately to the studio."}</p></div>
        </div>}
        {error && <p role="alert" className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <Button type="button" variant="outline" size="pill" disabled={step === 1} onClick={() => { setError(""); setStep(value => value - 1); }}><ArrowLeft className="h-4 w-4" />Back</Button>
          {step < 3 ? <Button type="button" variant="brand" size="pill" onClick={nextStep}>{step === 1 && selected?.department === "printing" ? "Continue to print service" : "Continue"} <ArrowRight className="h-4 w-4" /></Button> : <Button type="button" variant="brand" size="pill" onClick={continueToSubmission}>{authStatus === "signed-in" ? "Submit project brief" : authStatus === "loading" ? "Continue to submit brief" : "Sign in & submit brief"} <ArrowUpRight className="h-4 w-4" /></Button>}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-muted/30 p-4 text-sm"><span className="flex items-center gap-2 text-muted-foreground"><Sparkles className="h-4 w-4" />Not sure what fits? Browse our services first.</span><Link to="/services" className="inline-flex items-center gap-1 font-semibold">Explore services <ArrowUpRight className="h-4 w-4" /></Link></div>
    </div>
  </main>;
}
