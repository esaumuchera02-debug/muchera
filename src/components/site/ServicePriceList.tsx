import { priceFor } from "@/lib/service-prices";
import type { StudioService } from "@/lib/service-catalog";

export function ServicePriceList({ service }: { service: StudioService }) {
  const price = priceFor(service.department, service.slug);
  if (!price) return null;
  const currency = service.slug === "roll-up-banner-printing" ? "KSh" : "KES";
  const amountLabel = (amount: number) => service.slug === "roll-up-banner-printing" ? amount.toLocaleString("en-KE") : String(amount);
  return <div className="space-y-3 text-sm">
    {price.note && <p className="text-muted-foreground">{price.note}</p>}
    {price.addOn && <p className="text-muted-foreground">Lamination +KES {price.addOn} / sheet</p>}
    {price.options.map(option => <div key={option.label} className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{option.label}</span><span className="shrink-0 font-semibold text-catalog-accent">{currency} {amountLabel(option.amount)} <span className="font-normal text-muted-foreground">/ {option.unit}</span></span></div>)}
  </div>;
}