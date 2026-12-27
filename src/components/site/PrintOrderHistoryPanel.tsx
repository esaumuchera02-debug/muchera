import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Download, PackageCheck, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { usePrintCart } from "@/components/site/PrintCart";
import { readPrintCart } from "@/lib/print-cart";
import { cancelMyUnpaidPrintOrder } from "@/lib/print-checkout.functions";
import type { PrintOrder } from "@/lib/print-order";

type PrintOrderItem = { name?: string; quantity?: number; unit?: string };
type PrintOrderRow = {
  order_id: string;
  order_number: string;
  status: string;
  created_at: string;
  total_amount: number;
  fulfilment_method: string;
  items: PrintOrderItem[];
  turnaround: string | null;
  delivery_address: string | null;
  delivery_zone: string | null;
  delivery_notes: string | null;
  matatu_destination: string | null;
  matatu_route: string | null;
  matatu_recipient: string | null;
  subtotal: number | null;
  delivery_fee: number | null;
  turnaround_fee: number | null;
  discount_amount: number | null;
  paid_at: string | null;
  mpesa_receipt: string | null;
};
const money = (amount: number) => `KES ${Number(amount).toLocaleString("en-KE")}`;
const label = (status: string) => status.replace(/_/g, " ").replace(/\\b\\w/g, letter => letter.toUpperCase());
const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);

function downloadOrderReceipt(row: PrintOrderRow) {
  const created = new Date(row.created_at);
  const items = Array.isArray(row.items) ? row.items : [];
  const itemRows = items.map(item => `<tr><td>${escapeHtml(item.name || "Print item")}</td><td>${escapeHtml(item.quantity ?? "—")} ${escapeHtml(item.unit ?? "")}</td></tr>`).join("");
  const fulfilment = row.fulfilment_method === "delivery"
    ? [row.delivery_zone, row.delivery_address, row.delivery_notes].filter(Boolean).join(" · ") || "Delivery"
    : row.fulfilment_method === "matatu"
      ? [row.matatu_destination, row.matatu_route, row.matatu_recipient && `Recipient: ${row.matatu_recipient}`].filter(Boolean).join(" · ")
      : "Studio collection";
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Muchera order ${escapeHtml(row.order_number)}</title><style>body{font:14px/1.5 Arial,sans-serif;color:#171717;max-width:720px;margin:40px auto;padding:0 24px}header{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #171717;padding-bottom:18px}h1{font-size:24px;margin:0}p{margin:5px 0;color:#555}.meta{margin:24px 0;display:grid;grid-template-columns:1fr 1fr;gap:12px}.meta div{padding:12px;background:#f5f5f5;border-radius:8px}table{width:100%;border-collapse:collapse;margin:22px 0}th,td{text-align:left;padding:10px;border-bottom:1px solid #ddd}th{background:#f5f5f5}.total{font-size:20px;font-weight:700;text-align:right;margin-top:20px}.note{font-size:12px;color:#666;border-top:1px solid #ddd;margin-top:32px;padding-top:14px}@media print{body{margin:0 auto}}</style></head><body><header><div><h1>MUCHERA ORIGIN</h1><p>Print order receipt</p></div><div style="text-align:right"><strong>${escapeHtml(row.order_number)}</strong><p>${escapeHtml(created.toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }))}</p></div></header><div class="meta"><div><strong>Order status</strong><p>${escapeHtml(label(row.status))}</p></div><div><strong>Payment</strong><p>${row.paid_at ? `Paid · ${escapeHtml(new Date(row.paid_at).toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi" }))}` : "Not confirmed"}</p>${row.mpesa_receipt ? `<p>Ref: ${escapeHtml(row.mpesa_receipt)}</p>` : ""}</div><div><strong>Fulfilment</strong><p>${escapeHtml(fulfilment)}</p></div><div><strong>Turnaround</strong><p>${escapeHtml(row.turnaround || "To be confirmed")}</p></div></div><h2>Items</h2><table><thead><tr><th>Item</th><th>Quantity</th></tr></thead><tbody>${itemRows || "<tr><td colspan='2'>Item details unavailable</td></tr>"}</tbody></table><div class="total">Total: ${escapeHtml(money(Number(row.total_amount)))}</div><p class="note">This is an order receipt generated from your Muchera account. It is not a KRA eTIMS tax invoice. Final delivery details and any quoted adjustments are subject to confirmation by Muchera Origin.</p></body></html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `muchera-${row.order_number}-receipt.html`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function PrintOrderHistoryPanel() {
  const navigate = useNavigate();
  const cart = usePrintCart();
  const queryClient = useQueryClient();
  const cancelOrder = useServerFn(cancelMyUnpaidPrintOrder);
  const orders = useQuery({
    queryKey: ["customer-print-order-history"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("list_my_print_orders");
      if (error) throw error;
      return (data ?? []) as PrintOrderRow[];
    },
  });
  async function cancelOrderFromHistory(row: PrintOrderRow) {
    const confirmed = window.confirm(`Cancel unpaid order ${row.order_number}? This cannot be undone.`);
    if (!confirmed) return;
    try {
      await cancelOrder({ data: { orderId: row.order_id } });
      toast.success(`Order ${row.order_number} cancelled.`);
      await queryClient.invalidateQueries({ queryKey: ["customer-print-order-history"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This order could not be cancelled.");
    }
  }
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
    {!orders.isLoading && !orders.isError && orders.data?.length === 0 && <div className="mt-6 rounded-2xl border border-dashed p-10 text-center"><PackageCheck className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 font-semibold">No print orders found</p><p className="mt-1 text-sm text-muted-foreground">Orders placed while signed in with this verified account will appear here.</p><Button variant="brand" className="mt-5" onClick={() => void navigate({ to: "/services/printing" })}>Explore Print Studio</Button></div>}
    <div className="mt-5 space-y-3">{(orders.data ?? []).map(row => {
      const items = Array.isArray(row.items) ? row.items : [];
      const fulfilment = row.fulfilment_method === "delivery"
        ? [row.delivery_zone, row.delivery_address].filter(Boolean).join(" · ") || "Delivery address on file"
        : row.fulfilment_method === "matatu"
          ? [row.matatu_destination, row.matatu_route].filter(Boolean).join(" · ") || "Matatu parcel"
          : "Studio collection";
      return <article key={row.order_id} className="rounded-2xl border border-line bg-card p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{row.order_number}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(row.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})} · {row.fulfilment_method === "delivery" ? "Delivery" : row.fulfilment_method === "matatu" ? "Matatu parcel" : "Collection"}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{label(row.status)}</span></div>
        <div className="mt-4 rounded-xl bg-muted/40 p-3"><div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold">Order summary</p><span className="text-[11px] text-muted-foreground">{items.length} {items.length === 1 ? "item" : "items"}</span></div><ul className="mt-2 space-y-1.5">{items.slice(0, 4).map((item, index) => <li key={index} className="flex justify-between gap-3 text-xs"><span className="min-w-0 truncate text-muted-foreground">{item.name || "Print item"}</span><span className="shrink-0 font-medium">{item.quantity ?? "—"} {item.unit ?? ""}</span></li>)}</ul>{items.length > 4 && <p className="mt-1 text-[11px] text-muted-foreground">And {items.length - 4} more items</p>}<p className="mt-2 text-[11px] text-muted-foreground">{fulfilment}</p>{row.turnaround && <p className="mt-1 text-[11px] text-muted-foreground">Turnaround: {row.turnaround}</p>}</div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"><span className="font-display text-xl">{money(row.total_amount)}</span><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={() => downloadOrderReceipt(row)}><Download className="mr-1.5 h-4 w-4" />Download receipt</Button>{["awaiting_payment", "payment_failed", "payment_cancelled", "payment_timeout"].includes(row.status) && <Button type="button" variant="outline" size="sm" onClick={() => void cancelOrderFromHistory(row)}>Cancel order</Button>}<Button type="button" variant="outline" size="sm" disabled={!readPrintCart(JSON.stringify(row.items)).length} onClick={() => reorder(row)}>Reorder <ArrowRight className="ml-1 h-4 w-4" /></Button></div></div><p className="mt-2 text-[11px] text-muted-foreground">Reordering restores the specifications only. Attach current artwork and confirm live prices, delivery and turnaround at checkout.</p></article>;
    })}</div>
    <p className="mt-5 text-xs text-muted-foreground">Showing up to 50 orders linked to your signed-in account. Guest orders remain available through their secure order access link.</p>
  </section>;
}
