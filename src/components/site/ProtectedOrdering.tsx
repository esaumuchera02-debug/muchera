import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { freelanceProfiles, paymentTerms } from "@/lib/creative-payments";

export function ProtectedOrdering() {
  return <section id="payment-protection" aria-labelledby="payment-protection-heading" className="mt-8 rounded-2xl border border-line bg-paper p-5 sm:p-7">
    <div className="flex items-start gap-3"><ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-service-accent" /><div><p className="text-xs font-semibold uppercase text-service-accent">Hybrid creative ordering</p><h2 id="payment-protection-heading" className="mt-2 font-display text-2xl">Choose how your project payments are protected.</h2><p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">Select a preference in your brief. Nothing is charged here; the scope, price and payment arrangement are confirmed with you before work starts.</p></div></div>
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {(Object.keys(paymentTerms) as Array<keyof typeof paymentTerms>).map(key => {
        const option = paymentTerms[key];
        const href = key === "upwork" ? freelanceProfiles.upwork : key === "fiverr" ? freelanceProfiles.fiverr : key === "escrow" ? "https://www.escrow.com/" : undefined;
        const linkLabel = key === "upwork" ? "View Upwork profile" : key === "fiverr" ? "View Fiverr profile" : "About Escrow.com";
        return <article key={key} className="rounded-xl border border-line bg-paper-2 p-5"><h3 className="font-display text-xl">{option.title}</h3><p className="mt-2 text-sm font-medium">{option.summary}</p><ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">{option.points.map(point => <li key={point} className="flex gap-2"><span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-foreground" />{point}</li>)}</ul>{href && <Button asChild variant="brand-outline" size="pill" className="mt-5"><a href={href} target="_blank" rel="noopener noreferrer">{linkLabel}<ArrowUpRight /></a></Button>}</article>;
      })}
    </div>
    <p className="mt-5 text-xs leading-relaxed text-muted-foreground">External platforms are independent services and their current terms apply. Muchera does not claim to provide escrow for direct studio payments, and no escrow or freelance account is connected to this website.</p>
  </section>;
}
