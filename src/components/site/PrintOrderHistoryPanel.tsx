import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, PackageCheck, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { usePrintCart } from "@/components/site/PrintCart";
import { readPrintCart } from "@/lib/print-cart";
import type { PrintOrder } from "@/lib/print-order";

type PrintOrderRow = { order_id: string; order_number: string; status: string; created_at: string; total_amount: number; fulfilment_method: string; items: unknown };
const money = (amount: number) => `KES ${Number(amount).toLocaleString("en-KE")}`;
const label = (status: string) => status.replace(/_/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());

export function PrintOrderHistoryPanel() {
  const navigate = useNavigate();
  const cart = usePrintCart();
  const orders = useQuery({
    queryKey: ["customer-print-order-history"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("list_my_print_orders");
      if (error) throw error;
      return (data ?? []) as PrintOrderRow[];
    },
  });
  function reorder(row: PrintOrderRow) {
    const restored: PrintOrder[] = readPrintCart(JSON.stringify(row.items));
    if (!restored.length) return;
    cart.replace(restored);
    void navigate({ to: "/checkout" });
  }
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="font-display text-3xl sm:text-4xl">Print orders</h1><p className="mt-2 text-sm text-muted-foreground">See your recent print orders and repeat a previous configuration without entering everything again.</p></div><Button variant="outline" size="sm" onClick={() => void orders.refetch()}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button></div>
    {orders.isLoading && <p className="mt-6 text-sm text-muted-foreground">Loading your print orders…</p>}
    {orders.isError && <p role="alert" className="mt-6 rounded-xl border border-destructive/30 p-4 text-sm text-destructive">Your print order history could not be loaded. Please try again.</p>}
    {!orders.isLoading && !orders.isError && orders.data?.length === 0 && <div className="mt-6 rounded-2xl border border-dashed p-10 text-center"><PackageCheck className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 font-semibold">No print orders found</p><p className="mt-1 text-sm text-muted-foreground">Orders placed with this account email will appear here.</p><Button variant="brand" className="mt-5" onClick={() => void navigate({ to: "/services/printing" })}>Explore Print Studio</Button></div>}
    <div className="mt-5 space-y-3">{(orders.data ?? []).map(row => <article key={row.order_id} className="rounded-2xl border border-line bg-card p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{row.order_number}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(row.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})} · {row.fulfilment_method === "delivery" ? "Delivery" : "Collection"}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{label(row.status)}</span></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"><span className="font-display text-xl">{money(row.total_amount)}</span><Button type="button" variant="outline" size="sm" disabled={!readPrintCart(JSON.stringify(row.items)).length} onClick={() => reorder(row)}>Reorder <ArrowRight className="ml-1 h-4 w-4" /></Button></div><p className="mt-2 text-[11px] text-muted-foreground">Reordering restores the specifications only. Attach current artwork and confirm live prices, delivery and turnaround at checkout.</p></article>)}</div>
    <p className="mt-5 text-xs text-muted-foreground">Showing up to 50 orders placed using your signed-in account email. Guest orders using a different email remain available through their secure order access link.</p>
  </section>;
}
