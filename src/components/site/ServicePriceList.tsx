import { priceFor } from "@/lib/service-prices";
import type { StudioService } from "@/lib/service-catalog";

export function ServicePriceList({ service }: { service: StudioService }) {
  const price = priceFor(service.department, service.slug);
  if (!price) return null;
  const currency = "KSh";
  const amountLabel = (amount: number) => amount.toLocaleString("en-KE");
  return <div className="space-y-3 text-sm">
    {price.note && <p className="text-muted-foreground">{price.note}</p>}
    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Starting prices · KES</p>
    {price.addOn && <p className="text-muted-foreground">Lamination +KES {price.addOn} / sheet</p>}
    {price.options.map(option => <div key={option.label} className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{option.label}</span><span className="shrink-0 font-semibold text-catalog-accent">{currency} {amountLabel(option.amount)} <span className="font-normal text-muted-foreground">/ {option.unit}</span></span></div>)}
  </div>;
}