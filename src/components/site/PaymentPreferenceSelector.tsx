import { BriefcaseBusiness, CreditCard, MessageCircleQuestion, ShieldCheck, Store, Wallet } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { paymentPreferenceLabels, paymentPreferences } from "@/lib/creative-payments";

const options = [
  { value: "direct", icon: Wallet, detail: "50% to begin, 50% at the agreed completion stage. Paid directly to Muchera." },
  { value: "upfront", icon: CreditCard, detail: "Pay the agreed project total before work begins." },
  { value: "escrow", icon: ShieldCheck, detail: "Independent Escrow.com transaction, subject to its fees and terms." },
  { value: "upwork", icon: BriefcaseBusiness, detail: "Commission through Muchera's Upwork profile; milestones stay on Upwork." },
  { value: "fiverr", icon: Store, detail: "Place and manage the order through Muchera's Fiverr profile." },
  { value: "discuss", icon: MessageCircleQuestion, detail: "Not sure yet? Decide after reviewing the written quotation." },
] as const;

type Props = { value: string; onValueChange: (value: string) => void };

export function PaymentPreferenceSelector({ value, onValueChange }: Props) {
  return (
    <section className="rounded-2xl border border-line bg-paper-2 p-4 sm:p-6" aria-labelledby="payment-choice-heading">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-paper">
          <ShieldCheck className="h-4 w-4 text-service-accent" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-service-accent">Payment preference</p>
          <h4 id="payment-choice-heading" className="mt-1 font-display text-lg font-semibold sm:text-xl">How would you like to pay?</h4>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Choose your preferred arrangement. We'll confirm the final terms.</p>
        </div>
      </div>

      <RadioGroup value={value} onValueChange={onValueChange} className="payment-preference-scroll mt-4 flex w-full min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3" aria-label="Payment preference">
        {options.filter(option => paymentPreferences.includes(option.value as typeof paymentPreferences[number])).map(option => {
          const Icon = option.icon;
          const selected = value === option.value;
          return (
            <label key={option.value} htmlFor={`payment-${option.value}`} className={`flex w-full min-w-[calc(100%-0.25rem)] max-w-none flex-1 snap-start cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-service-accent sm:min-w-0 sm:max-w-none sm:p-4 ${selected ? "border-service-accent bg-paper ring-1 ring-service-accent/20" : "border-line bg-paper hover:border-service-accent/50"}`}>
              <RadioGroupItem id={`payment-${option.value}`} value={option.value} className="mt-0.5 shrink-0" />
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-paper-2">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug">{paymentPreferenceLabels[option.value]}</span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{option.detail}</span>
              </span>
            </label>
          );
        })}
      </RadioGroup>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Upwork and Fiverr apply only when you choose to commission through those platforms. Their payment protection, fees and dispute processes are managed by the platforms. Direct studio payments are not escrow.</p>
    </section>
  );
}
