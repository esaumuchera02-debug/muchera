import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { draftBrief, type BriefResult } from "@/lib/brief.functions";
import { Button } from "@/components/ui/button";
import { contact } from "@/lib/site";

export function BriefAssistant() {
  const [text, setText] = useState("");
  const run = useServerFn(draftBrief);
  const m = useMutation({ mutationFn: (description: string) => run({ data: { description } }) });
  const r: BriefResult | undefined = m.data;
  const b = r?.ok ? r.brief : null;
  const message = b ? `Hi Muchera, here's my project brief.\n\nService: ${b.serviceName}\n${b.title}\n${b.summary}\n\nGoals:\n- ${b.goals.join("\n- ")}\n\nDeliverables:\n- ${b.deliverables.join("\n- ")}` : "";
  return <section className="rounded-2xl border border-border bg-card p-5 sm:p-8" aria-labelledby="brief-h">
    <h2 id="brief-h" className="font-display text-2xl sm:text-3xl">Not sure which service you need?</h2>
    <p className="mt-2 text-sm text-muted-foreground">Describe your project in a few sentences. Our assistant will suggest a service and draft a clear brief you can send us.</p>
    <form className="mt-5" onSubmit={e => { e.preventDefault(); if (text.trim().length >= 15) m.mutate(text); }}>
      <label htmlFor="brief-text" className="sr-only">Project description</label>
      <textarea id="brief-text" value={text} onChange={e => setText(e.target.value)} maxLength={2000} rows={5} placeholder="e.g. I'm opening a juice bar in Ngara next month and need a logo, a menu and some posters…" className="w-full rounded-xl border border-border bg-background p-3 text-sm" />
      <div className="mt-3 flex flex-wrap items-center gap-3"><Button type="submit" variant="brand" size="pill" disabled={m.isPending || text.trim().length < 15}>{m.isPending ? "Drafting brief…" : "Get recommendation"}</Button><span className="text-xs text-muted-foreground">AI suggestion; we confirm details and pricing with you.</span></div>
    </form>
    {m.isError && <p className="mt-4 text-sm text-destructive">Something went wrong. Please try again.</p>}
    {r && !r.ok && <p className="mt-4 text-sm text-destructive">{r.error}</p>}
    {b && <div className="mt-6 border-t border-border pt-6">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">Recommended service</p>
      <h3 className="mt-1 font-display text-xl">{b.serviceName}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{b.reason}</p>
      <h4 className="mt-5 font-display text-lg">{b.title}</h4>
      <p className="mt-2 text-sm">{b.summary}</p>
      {([["Goals", b.goals], ["Deliverables", b.deliverables], ["Questions we'll ask", b.questions]] as const).map(([h, items]) => items.length > 0 && <div key={h} className="mt-4"><p className="text-sm font-medium">{h}</p><ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">{items.map(i => <li key={i}>{i}</li>)}</ul></div>)}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="brand" size="pill"><a href={`${contact.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">Send brief on WhatsApp</a></Button>
        <Button asChild variant="brand-outline" size="pill"><Link to={`/services/${b.department}/$service` as "/services/printing/$service"} params={{ service: b.slug }}>View {b.serviceName}</Link></Button>
      </div>
    </div>}
  </section>;
}
