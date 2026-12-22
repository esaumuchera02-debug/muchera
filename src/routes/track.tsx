import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Clock3, FileText, PackageCheck, RefreshCw, Truck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPrintOrderTracking } from "@/lib/print-checkout.functions";
import { contact } from "@/lib/site";

type TrackingStatus = "awaiting_payment" | "payment_pending" | "payment_failed" | "payment_cancelled" | "payment_timeout" | "paid" | "processing" | "ready" | "completed" | "cancelled";
type TrackingItem = { name: string; quantity: number; unit: string };
type TrackingArtworkFile = { name: string };
type PrintOrderTracking = {
  orderNumber: string; status: TrackingStatus; createdAt: string; totalAmount: number;
  subtotal: number; discountAmount: number; deliveryFee: number; turnaround: string | null; preferredDate: string | null;
  fulfilmentMethod: string; deliveryAddress: string | null; deliveryZone: string | null;
  matatuDestination: string | null; matatuRoute: string | null; matatuRecipient: string | null; matatuRecipientPhone: string | null;
  items: TrackingItem[]; artworkFiles: TrackingArtworkFile[];
};

export const Route = createFileRoute("/track")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>) => ({
    order: typeof search["order"] === "string" ? search["order"] : "",
    token: typeof search["token"] === "string" ? search["token"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Track your print order — MUCHERA ORIGIN" },
      { name: "description", content: "Securely check payment and production progress for your Muchera Origin print order." },
      { name: "robots", content: "noindex,nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: PrintOrderTrackingPage,
});

const money = (value: number) => "KES " + Number(value || 0).toLocaleString("en-KE");
const dateTime = (value: string) => new Date(value).toLocaleString("en-KE", {
  timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short",
});

function PrintOrderTrackingPage() {
  const { order, token } = Route.useSearch();
  const validLink = /^[0-9a-f-]{36}$/i.test(order) && /^[0-9a-f-]{36}$/i.test(token);
  const tracking = useQuery<PrintOrderTracking>({
    queryKey: ["public-print-order-tracking", order, token],
    queryFn: () => getPrintOrderTracking({ data: { orderId: order, statusToken: token } }),
    enabled: validLink,
    refetchInterval: 15000,
    retry: 1,
  });
  const data = tracking.data;
  const status = data?.status as TrackingStatus | undefined;
  const cancelled = status === "cancelled";
  const paymentIssue = status === "payment_failed" || status === "payment_cancelled" || status === "payment_timeout";
  const paymentConfirmed = ["paid", "processing", "ready", "completed"].includes(status || "");
  const productionStarted = ["processing", "ready", "completed"].includes(status || "");
  const artworkReceived = (data?.artworkFiles.length || 0) > 0;
  const progressStep = cancelled ? 0 : status === "completed" || status === "ready" ? 4 : status === "processing" ? 3 : paymentConfirmed ? 2 : 1;
  const whatsappText = data
    ? "Hello Muchera Origin, please help me with order " + data.orderNumber + ". Tracking link: https://muchera.co.ke/track?order=" + encodeURIComponent(order) + "&token=" + encodeURIComponent(token)
    : "";

  return (
    <main className="min-h-[75svh] bg-paper px-4 py-8 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <a href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-ink"><ArrowLeft className="h-4 w-4" /> Muchera Origin</a>
        <header className="mt-7">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-muted-foreground">MUCHERA ORIGIN · PRINT STUDIO</p>
          <h1 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">Track your order</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Check your payment and production progress using the private link sent with your order confirmation. This page refreshes automatically.</p>
        </header>

        {!validLink && (
          <section className="mt-7 rounded-2xl border border-line bg-card p-6 sm:p-8">
            <h2 className="text-lg font-semibold">Secure tracking link required</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Open the personal tracking link in your Muchera order confirmation email. For security, an order number alone cannot reveal order details.</p>
            <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex text-sm font-semibold underline underline-offset-4">Contact Muchera on WhatsApp</a>
          </section>
        )}

        {validLink && tracking.isLoading && (
          <section className="mt-7 rounded-2xl border border-line bg-card p-8 text-sm text-muted-foreground">Loading your secure order details…</section>
        )}

        {validLink && tracking.isError && !data && (
          <section className="mt-7 rounded-2xl border border-line bg-card p-6 sm:p-8">
            <h2 className="text-lg font-semibold">We couldn't open this tracking link</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">The link may be incomplete or invalid. Reopen the original confirmation email or contact the studio for help.</p>
            <Button type="button" variant="outline" className="mt-5" onClick={() => void tracking.refetch()}><RefreshCw className="mr-2 h-4 w-4" /> Try again</Button>
          </section>
        )}

        {data && status && (
          <>
            <section className="mt-7 overflow-hidden rounded-2xl border border-line bg-card">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-muted/30 p-5 sm:p-7">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.16em] text-muted-foreground">ORDER REFERENCE</p>
                  <h2 className="mt-1 font-display text-2xl">{data.orderNumber}</h2>
                  <p className="mt-2 text-xs text-muted-foreground">Placed {dateTime(data.createdAt)}</p>
                </div>
                <span className={"rounded-full px-3 py-1.5 text-xs font-semibold " + (cancelled ? "bg-destructive/10 text-destructive" : paymentConfirmed ? "bg-emerald-600/10 text-emerald-700" : "bg-muted text-foreground")}>
                  {status === "awaiting_payment" ? "Awaiting payment" : status === "payment_pending" ? "Payment prompt sent" : status === "payment_cancelled" ? "Payment cancelled" : status === "payment_timeout" ? "Payment timed out" : status === "payment_failed" ? "Payment not completed" : status === "paid" ? "Payment confirmed" : status === "processing" ? "In production" : status === "ready" ? "Ready" : status === "completed" ? "Completed" : "Cancelled"}
                </span>
              </div>

              <div className="grid gap-4 p-5 sm:grid-cols-3 sm:p-7">
                <div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-muted-foreground">Order total</p><p className="mt-1 text-xl font-bold tabular-nums">{money(data.totalAmount)}</p></div>{data.discountAmount>0&&<div className="mt-2"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-muted-foreground">Welcome discount</p><p className="mt-1 text-sm font-semibold text-emerald-700">−{money(data.discountAmount)}</p></div>}
                <div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-muted-foreground">Fulfilment</p><p className="mt-1 text-sm font-semibold">{data.fulfilmentMethod === "delivery" ? "Rider delivery" : data.fulfilmentMethod === "matatu" ? "Matatu parcel" : "Studio pickup"}</p></div>
                <div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-muted-foreground">Turnaround</p><p className="mt-1 text-sm font-semibold">{data.turnaround || "To be confirmed"}</p></div>
              </div>
              {data.fulfilmentMethod === "matatu" && <div className="border-t border-line bg-paper-2/50 p-5 sm:px-7"><p className="text-sm font-semibold">Matatu parcel details</p><p className="mt-2 text-xs text-muted-foreground">{data.matatuDestination} · {data.matatuRoute}</p><p className="mt-1 text-xs text-muted-foreground">Recipient: {data.matatuRecipient} · {data.matatuRecipientPhone}</p><p className="mt-2 text-xs text-muted-foreground">The parcel fare is paid separately to the matatu / parcel operator.</p></div>}
              {data.fulfilmentMethod === "delivery" && data.deliveryAddress && <div className="border-t border-line bg-paper-2/50 p-5 sm:px-7"><p className="text-sm font-semibold">Delivery address</p><p className="mt-2 text-xs text-muted-foreground">{data.deliveryAddress} · {data.deliveryZone}</p></div>}

              <div className="border-t border-line p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">Order progress</h3>
                  <Button type="button" size="sm" variant="ghost" onClick={() => void tracking.refetch()} disabled={tracking.isFetching}><RefreshCw className={"mr-2 h-4 w-4 " + (tracking.isFetching ? "animate-spin" : "")} />Refresh</Button>
                </div>
                <div className="tracking-progress mt-5" role="progressbar" aria-label="Order progress" aria-valuemin={0} aria-valuemax={4} aria-valuenow={progressStep}><span style={{ width: `${(progressStep / 4) * 100}%` }} /></div>
                <ol className="mt-5 space-y-5">
                  <li className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /><div><p className="text-sm font-semibold">Order received</p><p className="mt-1 text-xs text-muted-foreground">Your order has been saved by Muchera Origin.</p></div></li>
                  <li className="flex gap-3">{paymentConfirmed ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> : paymentIssue ? <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" /> : <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}<div><p className="text-sm font-semibold">M-Pesa payment</p><p className="mt-1 text-xs text-muted-foreground">{paymentConfirmed ? "Safaricom has confirmed your payment." : status === "payment_cancelled" ? "You cancelled the M-Pesa request. You can contact the studio to retry payment on this order." : status === "payment_timeout" ? "The M-Pesa request timed out. Contact the studio if you need a fresh payment prompt." : status === "payment_failed" ? "The payment was not completed. Contact the studio if you need help retrying." : status === "payment_pending" ? "Safaricom is processing your payment prompt." : "Payment confirmation is still pending."}</p></div></li>
                  <li className="flex gap-3">{artworkReceived ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> : <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}<div><p className="text-sm font-semibold">Artwork received</p><p className="mt-1 text-xs text-muted-foreground">{artworkReceived ? data.artworkFiles.length + " artwork file(s) attached to your order." : "No artwork file was attached at checkout. Contact the studio to supply artwork if needed."}</p></div></li>
                  <li className="flex gap-3">{productionStarted ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> : <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}<div><p className="text-sm font-semibold">Production</p><p className="mt-1 text-xs text-muted-foreground">{status === "processing" ? "Your order is being prepared." : status === "ready" || status === "completed" ? "Production is complete." : paymentConfirmed ? "Your order is awaiting production." : "Production starts after payment and artwork approval."}</p></div></li>
                  <li className="flex gap-3">{status === "ready" || status === "completed" ? <PackageCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> : cancelled ? <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" /> : <Truck className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}<div><p className="text-sm font-semibold">Collection / delivery</p><p className="mt-1 text-xs text-muted-foreground">{status === "ready" ? "Your order is ready. The studio will coordinate collection or delivery." : status === "completed" ? "This order has been completed." : cancelled ? "This order was cancelled." : "You'll be notified when your order is ready."}</p></div></li>
                </ol>
              </div>

              <div className="border-t border-line p-5 sm:p-7">
                <h3 className="font-semibold">Order summary</h3>
                <div className="mt-3 divide-y divide-line">
                  {data.items.map((item, index) => <div key={item.name + "-" + index} className="flex justify-between gap-4 py-3 text-sm"><span className="min-w-0">{item.name}<span className="ml-2 text-xs text-muted-foreground">{item.quantity} {item.unit}</span></span></div>)}
                </div>
                {data.artworkFiles.length > 0 && <div className="mt-4 rounded-xl bg-muted/40 p-4"><p className="text-xs font-semibold">Artwork files received</p><ul className="mt-2 space-y-1">{data.artworkFiles.map((file, index) => <li key={index} className="break-all text-xs text-muted-foreground"><FileText className="mr-1 inline h-3.5 w-3.5" />{file.name}</li>)}</ul></div>}
              </div>
            </section>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <a href={"https://wa.me/?text=" + encodeURIComponent(whatsappText)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">Ask about this order on WhatsApp</a>
              <a href="/" className="inline-flex min-h-11 items-center justify-center rounded-full border border-line px-5 text-sm font-semibold">Back to Muchera</a>
            </div>
            <p className="mt-5 text-center text-[11px] leading-5 text-muted-foreground">This private link gives access to this order only. Keep it secure and do not post it publicly.</p>
          </>
        )}
      </div>
    </main>
  );
}
