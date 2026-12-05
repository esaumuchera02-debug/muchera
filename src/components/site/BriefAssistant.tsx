import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { draftBrief, type BriefResult } from "@/lib/brief.functions";
import { Button } from "@/components/ui/button";
import { contact } from "@/lib/site";
import { briefMessage } from "@/lib/project-brief";
import { projectDraftKey } from "@/lib/project-schemas";
import { MessageCircle, Sparkles, LoaderCircle, ArrowUpRight } from "lucide-react";

export function BriefAssistant() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    return () => data.subscription.unsubscribe();
  }, []);
  const run = useServerFn(draftBrief);
  const m = useMutation({ mutationFn: (description: string) => run({ data: { description } }) });
  const r: BriefResult | undefined = m.data;
  const b = !m.isPending && r?.ok ? r.brief : null;
  const message = b ? briefMessage(b) : "";
  return <section id="project-brief" className="scroll-mt-28 border-t border-border py-10" aria-labelledby="brief-h" aria-busy={m.isPending}>
    <h2 id="brief-h" className="font-display text-2xl sm:text-3xl">Not sure which service you need?</h2>
    <form className="mt-5" onSubmit={e => { e.preventDefault(); if (text.trim().length >= 15) m.mutate(text); }}>
      <label htmlFor="brief-text" className="sr-only">Project description</label>
      <textarea id="brief-text" value={text} onChange={e => { setText(e.target.value); if (!m.isPending) m.reset(); }} disabled={m.isPending} minLength={15} maxLength={2000} required rows={5} placeholder="e.g. I'm opening a juice bar in Ngara next month and need a logo, a menu and some posters…" className="w-full rounded-md border border-border bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-describedby="brief-privacy" />
      <p id="brief-privacy" className="mt-2 text-xs text-muted-foreground">Your description is sent to an AI service. Please leave out private or sensitive information. Details and pricing are confirmed with the studio.</p>
      {signedIn === false && <p className="mt-3 text-sm">Please <Link to="/auth" className="underline">sign in or create a free account</Link> to use the brief assistant, or message us on WhatsApp.</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3"><Button type="submit" variant="brand" size="pill" disabled={m.isPending || signedIn !== true || text.trim().length < 15}>{m.isPending ? <LoaderCircle className="motion-safe:animate-spin" /> : <Sparkles />}{m.isPending ? "Drafting brief…" : "Get recommendation"}</Button></div>
    </form>
    {m.isError && <p role="alert" className="mt-4 text-sm text-destructive">Something went wrong. Please try again or message us on WhatsApp.</p>}
    {r && !r.ok && <p role="alert" className="mt-4 text-sm text-destructive">{r.error}</p>}
    {b && <div aria-live="polite" className="mt-6 border-t border-border pt-6">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">Recommended service</p>
      <h3 className="mt-1 font-display text-xl">{b.serviceName}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{b.reason}</p>
      <h4 className="mt-5 font-display text-lg">{b.title}</h4>
      <p className="mt-2 text-sm">{b.summary}</p>
      {([["Goals", b.goals], ["Deliverables", b.deliverables], ["Questions we'll ask", b.questions]] as const).map(([h, items]) => items.length > 0 && <div key={h} className="mt-4"><p className="text-sm font-medium">{h}</p><ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">{items.map(i => <li key={i}>{i}</li>)}</ul></div>)}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="brand" size="pill" className="h-auto min-h-12 whitespace-normal" onClick={() => {
          try { const generated = { title: b.title.slice(0, 120), description: message.slice(0, 6000), service_slug: b.slug }; sessionStorage.setItem(projectDraftKey, JSON.stringify(generated)); window.dispatchEvent(new CustomEvent("client-brief-drafted", { detail: generated })); }
          catch { /* Submission remains available if browser storage is disabled. */ }
          void navigate({ to: "/projects", search: { tab: "new" }, hash: "submit-brief" });
        }}><ArrowUpRight />Submit & track project</Button>
        <Button asChild variant="brand" size="pill" className="h-auto min-h-12 whitespace-normal"><a href={`${contact.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"><MessageCircle />Send brief on WhatsApp</a></Button>
        <Button asChild variant="brand-outline" size="pill" className="h-auto min-h-12 whitespace-normal"><Link to={b.department === "design" ? "/services/design/$service" : b.department === "motion" ? "/services/motion/$service" : "/services/printing/$service"} params={{ service: b.slug }}><ArrowUpRight />View {b.serviceName}</Link></Button>
      </div>
    </div>}
  </section>;
}
