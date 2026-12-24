import { ArrowUpRight, Check, CreditCard, ExternalLink, ShieldCheck, Wallet } from "lucide-react";
import { freelanceProfiles, paymentTerms } from "@/lib/creative-payments";

const stages = [
  { number: "01", title: "Share your brief", detail: "Tell us what you need and attach any useful references." },
  { number: "02", title: "Approve your quote", detail: "Confirm the deliverables, price, deadline and payment terms in writing." },
  { number: "03", title: "Fund the project", detail: "Use the agreed direct payment or the selected third-party platform." },
  { number: "04", title: "Review & receive", detail: "Review the work, settle any balance and receive the agreed final files." },
] as const;

const methods = [
  { key: "direct", icon: Wallet, eyebrow: "Split payment", tone: "paper" },
  { key: "upfront", icon: CreditCard, eyebrow: "Full payment", tone: "paper" },
  { key: "escrow", icon: ShieldCheck, eyebrow: "Independent escrow", tone: "dark" },
] as const;

export function ProtectedOrdering() {
  return (
    <section id="payment-protection" aria-labelledby="payment-protection-heading" className="mt-12 overflow-hidden rounded-3xl border border-line bg-paper shadow-sm">
      <div className="grid gap-6 border-b border-line bg-paper-2 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="max-w-2xl">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-service-accent">Clear terms. Confident projects.</p>
          <h2 id="payment-protection-heading" className="mt-3 max-w-xl font-display text-3xl leading-tight sm:text-4xl">Choose a payment route that feels right.</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Your quote confirms the scope, deliverables, timeline and payment arrangement before work begins. Select your preference in the project form.</p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-paper px-3 py-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-service-accent" /> No payment is taken with a quote request
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <div className="grid gap-4 lg:grid-cols-3">
          {methods.map(method => {
            const Icon = method.icon;
            const detail = paymentTerms[method.key];
            return <article key={method.key} className={`group flex h-full flex-col rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${method.tone === "dark" ? "border-foreground bg-foreground text-background" : "border-line bg-paper-2"}`}>
              <div className="flex items-center justify-between gap-3">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${method.tone === "dark" ? "bg-background/10" : "bg-paper"}`}><Icon className="h-5 w-5" /></span>
                <span className={`rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${method.tone === "dark" ? "border-background/20 text-background/70" : "border-line text-muted-foreground"}`}>{method.eyebrow}</span>
              </div>
              <h3 className="mt-5 font-display text-xl">{detail.title}</h3>
              <p className={`mt-2 text-sm leading-relaxed ${method.tone === "dark" ? "text-background/70" : "text-muted-foreground"}`}>{detail.summary}</p>
              <ul className={`mt-5 space-y-3 border-t pt-5 text-xs leading-relaxed ${method.tone === "dark" ? "border-background/20 text-background/75" : "border-line text-muted-foreground"}`}>
                {detail.points.map(point => <li key={point} className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />{point}</li>)}
              </ul>
              {method.key === "escrow" && <a href="https://www.escrow.com/" target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex w-fit items-center gap-1.5 pt-5 text-xs font-semibold underline underline-offset-4">How Escrow.com works <ArrowUpRight className="h-3.5 w-3.5" /></a>}
            </article>;
          })}
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-paper-2 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">Platform-managed protection</p><h3 className="mt-1 font-display text-xl">Prefer Upwork or Fiverr?</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Keep the contract, funded milestones or order, payment and dispute process on the platform you choose.</p></div>
            <div className="flex flex-wrap gap-2">
              <a href={freelanceProfiles.upwork} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-paper px-4 text-sm font-semibold transition-colors hover:bg-muted">Upwork <ExternalLink className="h-4 w-4" /></a>
              <a href={freelanceProfiles.fiverr} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-paper px-4 text-sm font-semibold transition-colors hover:bg-muted">Fiverr <ExternalLink className="h-4 w-4" /></a>
            </div>
          </div>
          <p className="mt-4 border-t border-line pt-4 text-[11px] leading-relaxed text-muted-foreground">Escrow.com, Upwork and Fiverr are independent services. Their own fees, eligibility, terms and dispute processes apply. Muchera does not hold escrow funds or control external platform accounts.</p>
        </div>

        <div className="mt-8 border-t border-line pt-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">From idea to delivery</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stages.map(stage => <div key={stage.number} className="border-l-2 border-service-accent/30 pl-4"><span className="text-[11px] font-bold tabular-nums text-service-accent">{stage.number}</span><h4 className="mt-2 text-sm font-semibold">{stage.title}</h4><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{stage.detail}</p></div>)}
          </div>
        </div>
      </div>
    </section>
  );
}
