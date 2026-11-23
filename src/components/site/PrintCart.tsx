import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { MessageCircle, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cartEstimate, cartWhatsApp, printCartKey, readPrintCart } from "@/lib/print-cart";
import { orderEstimate, type PrintOrder } from "@/lib/print-order";
import { PaymentMethods } from "./PaymentMethods";

type CartContext = { items: PrintOrder[]; ready: boolean; add: (order: PrintOrder) => void; open: () => void };
const PrintCartContext = createContext<CartContext | null>(null);
export function usePrintCart() {
  const value = useContext(PrintCartContext);
  if (!value) throw new Error("Print cart must be used within its provider");
  return value;
}
const money = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;
export function PrintCartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<PrintOrder[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try { setItems(readPrintCart(localStorage.getItem(printCartKey))); } catch { setError("Your browser cannot save this cart. Keep this page open until you send your order."); }
    setReady(true);
    const sync = (event: StorageEvent) => { if (event.key === printCartKey || event.key === null) setItems(readPrintCart(event.newValue)); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(printCartKey, JSON.stringify(items)); } catch { setError("Your browser cannot save this cart. Keep this page open until you send your order."); }
  }, [items, ready]);
  const total = cartEstimate(items);
  const url = cartWhatsApp(items);
  return <PrintCartContext.Provider value={{ items, ready, add: order => { setItems(previous => [...previous, order]); setOpen(true); }, open: () => setOpen(true) }}>
    {children}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Your print cart</DialogTitle></DialogHeader>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!items.length ? <div className="py-6 text-center"><ShoppingCart className="mx-auto h-9 w-9 text-muted-foreground" /><p className="mt-4">Your cart is empty.</p><Button variant="brand" asChild className="mt-5"><Link to="/services/printing" onClick={() => setOpen(false)}>Browse printing</Link></Button></div> : <>
        <ul className="space-y-4">{items.map((item, index) => <li key={`${item.slug}-${index}`} className="flex min-w-0 justify-between gap-3 border-b border-line pb-4"><div className="min-w-0"><strong className="break-words">{item.name}</strong><p className="mt-1 text-sm text-muted-foreground">{item.quantity} {item.unit} · {item.speed}</p><p className="mt-1 break-words text-xs text-muted-foreground">{Object.values(item.selections).filter(Boolean).join(" · ")}</p><p className="mt-2 text-sm">{orderEstimate(item).total === null ? "Quoted on WhatsApp" : money(orderEstimate(item).total ?? 0)}</p></div><Button variant="ghost" size="icon" title={`Remove ${item.name}`} aria-label={`Remove ${item.name}`} onClick={() => setItems(previous => previous.filter((_, i) => i !== index))} className="shrink-0"><Trash2 /></Button></li>)}</ul>
        <div className="flex flex-wrap justify-between gap-3 border-b border-line py-4"><span className="text-sm">{total.needsQuote ? "Priced items subtotal" : "Estimated total"}</span><strong>{money(total.knownTotal)}</strong></div>
        <p className="text-xs text-muted-foreground">{total.needsQuote ? "Some items need a quote. " : ""}Final pricing and additional fees are confirmed before printing.</p>
        <PaymentMethods />
        <Button asChild variant="brand" className="service-action h-auto min-h-12 whitespace-normal"><a href={url} target="_blank" rel="noopener noreferrer"><MessageCircle />Order cart on WhatsApp</a></Button><p className="text-xs text-muted-foreground">Send your artwork files in the same WhatsApp chat.</p>
      </>}
    </DialogContent></Dialog>
  </PrintCartContext.Provider>;
}

export function HeaderCart() {
  const { items, open, ready } = usePrintCart();
  return <Button variant="outline" size="icon" disabled={!ready} title="View print cart" aria-label={`View print cart, ${items.length} items`} onClick={open} className="relative h-11 w-11 shrink-0 rounded-full border-line"><ShoppingCart className="h-5 w-5" /><span aria-hidden="true" className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-paper">{items.length > 99 ? "99+" : items.length}</span></Button>;
}