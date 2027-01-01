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

      <RadioGroup value={value} onValueChange={onValueChange} className="mt-4 grid w-full min-w-0 grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3" aria-label="Payment preference">
        {options.filter(option => paymentPreferences.includes(option.value as typeof paymentPreferences[number])).map(option => {
          const Icon = option.icon;
          const selected = value === option.value;
          return (
            <label
              key={option.value}
              htmlFor={`payment-${option.value}`}
              className={`group flex min-h-[88px] min-w-0 cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all duration-200 focus-within:ring-2 focus-within:ring-service-accent sm:min-h-[96px] sm:gap-3 sm:p-3 ${selected ? "border-service-accent bg-paper shadow-sm ring-1 ring-service-accent/20" : "border-line bg-paper hover:border-service-accent/50 hover:bg-paper-2"}`}
            >
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${selected ? "bg-service-accent text-white" : "border border-line bg-paper-2 text-foreground group-hover:border-service-accent/40"}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold leading-snug sm:text-sm">{paymentPreferenceLabels[option.value]}</span>
                <span className="mt-1 block text-[10px] leading-snug text-muted-foreground sm:text-[11px]">{option.detail}</span>
              </span>
              <RadioGroupItem id={`payment-${option.value}`} value={option.value} className="mt-0.5 h-4 w-4 shrink-0" />
            </label>
          );
        })}
      </RadioGroup>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Upwork and Fiverr apply only when you choose to commission through those platforms. Their payment protection, fees and dispute processes are managed by the platforms. Direct studio payments are not escrow.</p>
    </section>
  );
}
