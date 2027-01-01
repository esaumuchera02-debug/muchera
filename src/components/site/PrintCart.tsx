import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cartEstimate, cartPrintSubtotal, cartWhatsApp, hasValidArtworkReservations, printCartKey, readPrintCart } from "@/lib/print-cart";
import { FREE_NAIROBI_DELIVERY_THRESHOLD } from "@/lib/print-delivery";
import { orderEstimate, type PrintOrder } from "@/lib/print-order";
import { SavedPrintConfigurations } from "@/components/site/SavedPrintConfigurations";

type CartContext = { items: PrintOrder[]; ready: boolean; add: (order: PrintOrder) => void; clear: () => void; replace: (items: PrintOrder[]) => void; open: () => void };
const PrintCartContext = createContext<CartContext | null>(null);
export function useOptionalPrintCart() {
  return useContext(PrintCartContext);
}

export function usePrintCart() {
  const value = useOptionalPrintCart();
  if (!value) throw new Error("Print cart must be used within its provider");
  return value;
}
const money = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;

export function PrintCartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<PrintOrder[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const clear = useCallback(() => {
    setItems([]);
    try { localStorage.removeItem(printCartKey); }
    catch { setError("Your browser could not clear the saved cart."); }
  }, []);

  useEffect(() => {
    try { setItems(readPrintCart(localStorage.getItem(printCartKey))); }
    catch { setError("Your browser cannot save this cart. Keep this page open until checkout."); }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key === printCartKey || event.key === null) setItems(readPrintCart(event.newValue));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(printCartKey, JSON.stringify(items)); }
    catch { setError("Your browser cannot save this cart. Keep this page open until checkout."); }
  }, [items, ready]);

  const total = cartEstimate(items);
  const itemsMissingArtwork = items.filter(item => !hasValidArtworkReservations(item));
  const printSubtotal = cartPrintSubtotal(items);
  const deliveryProgress = Math.min(100, Math.round((printSubtotal.knownTotal / FREE_NAIROBI_DELIVERY_THRESHOLD) * 100));
  const freeDeliveryQualified = printSubtotal.knownTotal >= FREE_NAIROBI_DELIVERY_THRESHOLD;
  const quoteOnlyCart = printSubtotal.needsQuote && printSubtotal.knownTotal === 0;
  const remainingForFreeDelivery = FREE_NAIROBI_DELIVERY_THRESHOLD - printSubtotal.knownTotal;
  const showQuickAddOns = items.length > 0 && remainingForFreeDelivery > 0 && remainingForFreeDelivery <= 2_000 && !quoteOnlyCart;
  const updateQuantity = (index: number, change: number) => {
    setItems(previous => previous.flatMap((item, i) => {
      if (i !== index) return [item];
      const quantity = Math.max(1, Math.min(100000, item.quantity + change));
      return [{ ...item, quantity }];
    }));
  };

  return (
    <PrintCartContext.Provider value={{
      items,
      ready,
      add: order => { setItems(previous => [...previous, order]); setOpen(true); },
      clear,
      replace: nextItems => setItems(nextItems),
      open: () => setOpen(true),
    }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex h-[min(94dvh,860px)] max-h-[min(94dvh,860px)] min-h-0 w-[calc(100%-1rem)] max-w-[560px] flex-col gap-0 overflow-hidden rounded-[1.75rem] border border-line bg-paper p-0 shadow-2xl [&>button:last-child]:hidden">
          <DialogHeader className="flex shrink-0 flex-row items-center justify-between border-b border-line px-5 py-5 text-left">
            <div>
              <DialogTitle className="text-xl font-bold tracking-tight">Your cart <span className="text-muted-foreground">({items.reduce((count, item) => count + item.quantity, 0)})</span></DialogTitle>
              <p className="mt-1 text-xs text-muted-foreground">Review your print orders before checkout.</p>
            </div>
            <button type="button" aria-label="Close cart" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition hover:bg-paper-2 hover:text-ink"><X className="h-4 w-4" /></button>
          </DialogHeader>

          {items.length > 0 && (
            <div className="shrink-0 px-5 pt-4">
              {quoteOnlyCart ? (
                <p className="rounded-xl border border-line bg-paper-2/60 px-3 py-3 text-xs leading-5 text-muted-foreground">
                  Items requiring a custom quote are reviewed separately and do not count toward free delivery.
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <p className={`text-xs font-semibold ${freeDeliveryQualified ? "text-emerald-700 dark:text-emerald-400" : "text-ink"}`}>
                      {freeDeliveryQualified
                        ? "You've qualified for free Nairobi delivery!"
                        : `Add ${money(FREE_NAIROBI_DELIVERY_THRESHOLD - printSubtotal.knownTotal)} more for free Nairobi delivery`}
                    </p>
                    <span className={`shrink-0 text-[11px] font-bold tabular-nums ${freeDeliveryQualified ? "rounded-full bg-emerald-500/10 px-2 py-1 text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}>
                      {freeDeliveryQualified ? "Free delivery unlocked" : `${deliveryProgress}%`}
                    </span>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-paper-2"
                    role="progressbar"
                    aria-label="Progress towards free Nairobi delivery"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={deliveryProgress}
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none ${freeDeliveryQualified ? "bg-emerald-500" : "bg-service-accent"}`}
                      style={{ width: `${deliveryProgress}%` }}
                    />
                  </div>
                  {printSubtotal.needsQuote && (
                    <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
                      Custom-quote items are reviewed separately and do not count toward the threshold.
                    </p>
                  )}
                </>
              )}
              {showQuickAddOns && (
                <section aria-label="Print products to help reach free delivery" className="mt-4 rounded-2xl border border-line bg-paper-2/50 p-3">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">Complete your print order</p>
                      <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">Choose a product to configure it and upload your artwork before adding it to your cart.</p>
                    </div>
                  </div>
                  <div className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1">
                    {[
                      { slug: "business-card-printing", name: "Business Cards" },
                      { slug: "flyer-printing", name: "Printed Flyers" },
                      { slug: "envelopes", name: "Printed Envelopes" },
                    ].map(product => (
                      <div key={product.slug} className="flex min-w-[12rem] shrink-0 snap-start flex-col items-start justify-between gap-3 rounded-xl border border-line bg-paper p-3">
                        <p className="min-w-0 text-xs font-semibold">{product.name}</p>
                        <Button type="button" variant="outline" size="sm" asChild className="h-8 w-full shrink-0 rounded-full px-3 text-xs">
                          <Link to="/services/printing/$service" params={{ service: product.slug }} onClick={() => setOpen(false)}>
                            Configure <ArrowRight className="ml-1 h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {error && <p role="alert" className="px-5 pt-3 text-sm text-destructive">{error}</p>}
          {!items.length ? (
            <div className="px-6 py-12 text-center">
              <ShoppingCart className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-4 font-semibold">Your cart is empty</p>
              <p className="mt-1 text-sm text-muted-foreground">Explore our print services and add a project to get started.</p>
              <Button variant="brand" asChild className="mt-6 rounded-full"><Link to="/services/printing" onClick={() => setOpen(false)}>Browse printing</Link></Button>
            </div>
          ) : (
            <>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
                <div className="space-y-0">
                {items.map((item, index) => {
                  const estimate = orderEstimate(item);
                  const artworkReady = hasValidArtworkReservations(item);
                  return (
                    <div key={`${item.slug}-${index}`} className="flex gap-3 border-b border-line py-4 last:border-0">
                      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-paper-2 text-muted-foreground"><ShoppingCart className="h-5 w-5" /></div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0"><p className="break-words text-sm font-semibold leading-5">{item.name}</p></div>
                          <p className="shrink-0 text-sm font-semibold">{estimate.total === null ? "Quote" : money(estimate.total)}</p>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{Object.values(item.selections).filter(Boolean).join(" · ") || item.unit}</p>
                         {!artworkReady && <p role="alert" className="mt-2 rounded-lg border border-destructive/25 bg-destructive/5 px-2.5 py-2 text-[11px] leading-4 text-destructive">Artwork upload needs attention. Remove this saved item and add it again after uploading your print-ready file.</p>}
                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-line">
                            <button type="button" aria-label={`Decrease ${item.name} quantity`} onClick={() => updateQuantity(index, -1)} className="grid h-8 w-8 place-items-center rounded-l-full hover:bg-paper-2"><Minus className="h-3.5 w-3.5" /></button>
                            <span className="min-w-8 text-center text-xs font-semibold tabular-nums">{item.quantity}</span>
                            <button type="button" aria-label={`Increase ${item.name} quantity`} onClick={() => updateQuantity(index, 1)} className="grid h-8 w-8 place-items-center rounded-r-full hover:bg-paper-2"><Plus className="h-3.5 w-3.5" /></button>
                          </div>
                          <button type="button" onClick={() => setItems(previous => previous.filter((_, i) => i !== index))} className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <SavedPrintConfigurations items={items} onRestore={restored => { setItems(restored); setOpen(false); }} />
              </div>

              <div className="shrink-0 border-t border-line bg-paper/95 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 backdrop-blur">
                <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{total.needsQuote ? "Priced items subtotal" : "Subtotal"}</span><span className="font-semibold tabular-nums">{total.needsQuote && total.knownTotal === 0 ? "Quote required" : money(total.knownTotal)}</span></div>
                <div className="mt-2 flex items-center justify-between gap-3 text-sm"><span className="text-muted-foreground">Delivery</span><span className="text-right text-xs text-muted-foreground">Options and fees confirmed at checkout</span></div>
                <div className="mt-3 flex items-center justify-between border-t border-line pt-3"><span className="font-semibold">Estimated total</span><span className="text-lg font-bold tracking-tight">{total.needsQuote ? "Quote required" : money(total.knownTotal)}</span></div>
                <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{total.needsQuote ? "Some items require a custom quote. " : ""}Final pricing and fulfilment fees are confirmed at checkout.</p>
                 {itemsMissingArtwork.length > 0 && <p role="alert" className="mt-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs leading-5 text-destructive">{itemsMissingArtwork.length} {itemsMissingArtwork.length === 1 ? "item is" : "items are"} missing a valid artwork upload reservation. Re-upload the artwork from the relevant print service page before checkout.</p>}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button variant="outline" asChild className="h-11 rounded-full border-line"><Link to="/services/printing" onClick={() => setOpen(false)}>Continue shopping</Link></Button>
                  {total.needsQuote ? <Button variant="brand" asChild className="h-11 rounded-full"><a href={cartWhatsApp(items)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>Request quote <ArrowRight className="ml-1 h-4 w-4" /></a></Button> : <Button variant="brand" disabled={itemsMissingArtwork.length > 0} title={itemsMissingArtwork.length > 0 ? "Re-upload missing artwork before checkout" : undefined} asChild={itemsMissingArtwork.length === 0} className="h-11 rounded-full">{itemsMissingArtwork.length > 0 ? "Fix artwork first" : <Link to="/checkout" onClick={() => setOpen(false)}>Checkout <ArrowRight className="ml-1 h-4 w-4" /></Link>}</Button>}
                </div>
                <p className="mt-3 text-center text-[11px] leading-4 text-muted-foreground">Online checkout is the recommended way to place and pay for priced orders. Eligible online offers are shown at checkout. Use WhatsApp for custom quotations or help before ordering.</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PrintCartContext.Provider>
  );
}

export function HeaderCart() {
  const { items, open, ready } = usePrintCart();
  const quantity = items.length;
  return <Button variant="outline" size="icon" disabled={!ready} title="View cart" aria-label={`View cart, ${quantity} ${quantity === 1 ? "item" : "items"}`} onClick={open} className="relative h-11 w-11 shrink-0 rounded-full border-line">
    <ShoppingCart className="h-5 w-5" />
    <span key={quantity} aria-hidden="true" className="cart-count-bump absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-paper">{quantity > 99 ? "99+" : quantity}</span>
  </Button>;
}
