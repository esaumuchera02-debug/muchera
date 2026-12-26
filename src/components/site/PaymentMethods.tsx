import { CreditCard, Landmark, Smartphone, Wallet } from "lucide-react";
import { paymentMethods } from "@/lib/payment-methods";
import { PaymentProviderMark } from "@/components/site/PaymentProviderMark";

const icons = [Smartphone, Landmark, CreditCard, Wallet];
export function PaymentMethods({ dark = false }: { dark?: boolean }) {
  return <div aria-label="Accepted payment methods" className={dark ? "text-paper/80" : "text-muted-foreground"}><p className="text-xs font-semibold">Accepted payments</p><ul className="mt-3 flex flex-wrap gap-x-4 gap-y-3">{paymentMethods.map((method, index) => { const Icon = icons[index]; return <li key={method} className="inline-flex items-center gap-1.5 text-xs">{method.toLowerCase().includes("m-pesa") ? <PaymentProviderMark provider="mpesa" className="h-6" /> : method.toLowerCase().includes("paypal") ? <PaymentProviderMark provider="paypal" className="h-6" /> : Icon && <Icon className="h-4 w-4" />}{method}</li>; })}</ul></div>;
}