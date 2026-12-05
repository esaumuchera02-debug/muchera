import { ArrowUpRight, Check, ShieldCheck, Wallet } from "lucide-react";
import { freelanceProfiles, paymentTerms } from "@/lib/creative-payments";

const stages = [
  { number: "01", title: "Brief & quote", detail: "We agree the scope, deliverables, price and timeline." },
  { number: "02", title: "Choose a route", detail: "Confirm direct payment, escrow or a freelance platform." },
  { number: "03", title: "Create & review", detail: "Work begins under the agreed terms, with room for feedback." },
  { number: "04", title: "Approve & deliver", detail: "Settle the balance or approve the platform release, then receive final files." },
] as const;

const direct = paymentTerms.direct;
const escrow = paymentTerms.escrow;
const platformItems = [
  { label: "Upwork", href: freelanceProfiles.upwork, detail: paymentTerms.upwork },
  { label: "Fiverr", href: freelanceProfiles.fiverr, detail: paymentTerms.fiverr },
] as const;

export function ProtectedOrdering() {
  return (
    <section id="payment-protection" aria-labelledby="payment-protection-heading" className="mt-10 overflow-hidden rounded-2xl border border-line bg-paper">
      <div className="grid gap-6 border-b border-line p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-service-accent">A clear way to work together</p>
          <h2 id="payment-protection-heading" className="mt-3 max-w-xl font-display text-2xl leading-tight sm:text-3xl">A payment process that works for you.</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Choose the arrangement that suits your project. We confirm the scope, price and payment terms with you before any work begins.</p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-paper-2 px-3 py-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-service-accent" />
          No payment is taken on this page
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">01 / Payment options</p>
            <h3 className="mt-2 font-display text-xl sm:text-2xl">Choose your preferred route</h3>
          </div>
          <span className="hidden text-xs text-muted-foreground sm:block">Three ways to commission your project</span>
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          <article className="flex flex-col rounded-xl border border-line bg-paper-2 p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-paper text-foreground"><Wallet className="h-5 w-5" /></span>
              <span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Direct</span>
            </div>
            <h4 className="mt-5 font-display text-lg">{direct.title}</h4>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">A straightforward two-part payment directly with the studio.</p>
            <ul className="mt-4 space-y-3 border-t border-line pt-4 text-xs leading-relaxed text-muted-foreground">
              {direct.points.map(point => <li key={point} className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-service-accent" />{point}</li>)}
            </ul>
            <p className="mt-auto pt-5 text-[11px] font-medium text-muted-foreground">Direct studio payments are not escrow.</p>
          </article>

          <article className="flex flex-col rounded-xl border border-foreground/25 bg-foreground p-5 text-background">
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-background/10 text-background"><ShieldCheck className="h-5 w-5" /></span>
              <span className="rounded-full border border-background/25 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-background/75">Third-party escrow</span>
            </div>
            <h4 className="mt-5 font-display text-lg">{escrow.title}</h4>
            <p className="mt-2 text-sm leading-relaxed text-background/70">Use an independent transaction for the agreed creative work.</p>
            <ul className="mt-4 space-y-3 border-t border-background/20 pt-4 text-xs leading-relaxed text-background/75">
              {escrow.points.map(point => <li key={point} className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-background" />{point}</li>)}
            </ul>
            <a href="https://www.escrow.com/" target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex w-fit items-center gap-1.5 pt-5 text-xs font-semibold text-background underline decoration-background/40 underline-offset-4 hover:decoration-background">How Escrow.com works <ArrowUpRight className="h-3.5 w-3.5" /></a>
          </article>

          <article className="flex flex-col rounded-xl border border-line bg-paper-2 p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-paper text-foreground"><ArrowUpRight className="h-5 w-5" /></span>
              <span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Freelance platforms</span>
            </div>
            <h4 className="mt-5 font-display text-lg">Hire me on a platform</h4>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Prefer a familiar freelance marketplace? Find my profile and place your order there.</p>
            <div className="mt-5 grid gap-2 border-t border-line pt-4">
              {platformItems.map(item => <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" className="group flex min-h-14 items-center justify-between gap-3 rounded-lg border border-line bg-paper px-3.5 py-3 transition-colors hover:border-foreground/40 hover:bg-muted/50">
                <span className="flex min-w-0 items-center gap-3">
                  <span aria-hidden="true" className="flex h-8 min-w-8 items-center justify-center rounded-md bg-foreground px-1.5 text-[10px] font-black tracking-tight text-background">{item.label === "Upwork" ? "up" : "fi"}</span>
                  <span className="min-w-0"><span className="block text-sm font-semibold">Hire me on {item.label}</span><span className="mt-0.5 block text-[11px] text-muted-foreground">{item.detail.summary}</span></span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>)}
            </div>
            <p className="mt-auto pt-5 text-[11px] leading-relaxed text-muted-foreground">Each platform's own fees, terms and dispute process apply.</p>
          </article>
        </div>

        <div className="mt-8 border-t border-line pt-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">02 / What happens next</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stages.map(stage => (
              <div key={stage.number} className="relative border-l border-line pl-4">
                <span className="text-[11px] font-semibold tabular-nums text-service-accent">{stage.number}</span>
                <h4 className="mt-2 text-sm font-semibold">{stage.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{stage.detail}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-7 border-t border-line pt-4 text-[11px] leading-relaxed text-muted-foreground">External platforms are independent services. Their fees, terms and dispute processes apply. Muchera does not provide escrow for direct studio payments, and no external payment account is connected to this website. Tell us your preferred route in the enquiry form and we'll confirm the details in your quote.</p>
      </div>
    </section>
  );
}
