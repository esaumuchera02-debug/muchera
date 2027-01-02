import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaymentProviderMark } from "@/components/site/PaymentProviderMark";
import { ContentLoading } from "@/components/site/PageLoading";
import { getPublicCustomOffer, requestCustomOfferPayment, respondToCustomOffer } from "@/lib/custom-offers.functions";
import { capturePayPalCustomOfferCheckout, createPayPalCustomOfferCheckout } from "@/lib/paypal-custom-offer.functions";

export const Route = createFileRoute("/offer/$token")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Custom offer | MUCHERA ORIGIN" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: PublicCustomOffer,
});

const money = (value: number) => "KES " + value.toLocaleString("en-KE");
function PublicCustomOffer() {
  const { token } = Route.useParams();
  const queryClient = useQueryClient();
  const offerQuery = useQuery({ queryKey: ["public-custom-offer", token], queryFn: () => getPublicCustomOffer({ data: { token } }) });
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [paypalBusy, setPaypalBusy] = useState(false);
  const [paypalSessionId, setPaypalSessionId] = useState<string | null>(null);
  const offer = offerQuery.data;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["public-custom-offer", token] });
  async function verifyPayPalSession(sessionId: string) {
    setPaypalBusy(true);
    setPaypalSessionId(sessionId);
    try {
      const result = await capturePayPalCustomOfferCheckout({ data: { token, sessionId } });
      if (result.completed) {
        toast.success("PayPal payment confirmed: " + money(Number(result.amountKes)) + ".");
        setPaypalSessionId(null);
        await refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "PayPal is not yet confirmed. Do not pay again.");
    } finally {
      setPaypalBusy(false);
    }
  }
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session");
    const paypalState = params.get("paypal");
    if (!sessionId || !paypalState) return;
    window.history.replaceState({}, "", window.location.pathname);
    if (paypalState === "cancel") {
      toast.message("PayPal checkout was cancelled. No payment was recorded.");
      return;
    }
    if (paypalState !== "return") return;
    void verifyPayPalSession(sessionId);
  }, [token]);
  async function respond(response: "accepted" | "declined") {
    setBusy(true);
    try { await respondToCustomOffer({ data: { token, response } }); toast.success(response === "accepted" ? "Offer accepted." : "Offer declined."); await refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not save your response."); }
    finally { setBusy(false); }
  }
  async function payPal() {
    const value = amount.trim() ? Number(amount) : Number(offer?.balance);
    if (!Number.isSafeInteger(value) || value <= 0 || value > Number(offer?.balance)) {
      toast.error("Enter an amount within the outstanding balance.");
      return;
    }
    setPaypalBusy(true);
    try {
      const checkout = await createPayPalCustomOfferCheckout({ data: { token, amountKes: value } });
      const confirmed = window.confirm("Continue to PayPal?\\n\\nMuchera amount: " + money(checkout.amountKes) + "\\nPayPal charge: USD " + checkout.amountUsd + "\\nExchange rate: 1 KES = " + checkout.exchangeRate.toFixed(8) + " USD");
      if (!confirmed) {
        toast.message("Checkout not started. No payment was taken.");
        setPaypalBusy(false);
        return;
      }
      window.location.assign(checkout.approvalUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start PayPal checkout.");
      setPaypalBusy(false);
    }
  }
  async function pay() {
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value <= 0 || value > Number(offer?.balance)) { toast.error("Enter an amount within the outstanding balance."); return; }
    setBusy(true);
    try { await requestCustomOfferPayment({ data: { token, amount: value } }); toast.success("M-PESA prompt sent to the phone saved with this offer. Complete it on your phone."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not send the M-PESA prompt."); }
    finally { setBusy(false); }
  }
  if (offerQuery.isLoading) return <ContentLoading label="Loading your offer…" className="container-x py-10 sm:py-16" />;
  if (offerQuery.isError || !offer) return <main className="container-x py-20"><section className="mx-auto max-w-xl rounded-3xl border bg-card p-8"><h1 className="font-display text-2xl">Offer unavailable</h1><p className="mt-2 text-sm text-muted-foreground">This private offer link may be invalid or expired. Contact Muchera Origin for help.</p></section></main>;
  const expired = !!offer.expires_at && new Date(offer.expires_at).getTime() < Date.now();
  return <main className="container-x min-h-screen py-10 sm:py-16"><section className="mx-auto max-w-3xl overflow-hidden rounded-3xl border bg-card shadow-sm">
    <div className="border-b bg-muted/30 p-6 sm:p-9"><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">MUCHERA ORIGIN · CUSTOM OFFER</p><h1 className="mt-3 font-display text-3xl sm:text-4xl">{offer.title}</h1><p className="mt-2 text-sm text-muted-foreground">Prepared for {offer.client_name} · {offer.offer_number}</p>{offer.description && <p className="mt-5 whitespace-pre-wrap text-sm leading-7">{offer.description}</p>}</div>
    <div className="p-6 sm:p-9"><div className="overflow-hidden rounded-2xl border"><div className="grid grid-cols-[1fr_auto] gap-3 border-b bg-muted/40 px-4 py-3 text-xs font-semibold"><span>DESCRIPTION</span><span>AMOUNT</span></div>{(offer.line_items as any[]).map((item,index)=><div key={index} className="grid grid-cols-[1fr_auto] gap-3 border-b px-4 py-4 text-sm"><div><p className="font-medium">{item.description}</p><p className="mt-1 text-xs text-muted-foreground">{item.quantity} × {money(Number(item.unitPrice))}</p></div><p className="font-medium tabular-nums">{money(Number(item.lineTotal ?? item.quantity * item.unitPrice))}</p></div>)}<div className="space-y-2 p-4 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(Number(offer.subtotal))}</span></div>{Number(offer.discount)>0&&<div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>−{money(Number(offer.discount))}</span></div>}<div className="flex justify-between border-t pt-3 text-base font-bold"><span>Total</span><span>{money(Number(offer.total_amount))}</span></div><div className="flex justify-between text-xs text-muted-foreground"><span>Paid</span><span>{money(Number(offer.paidAmount))}</span></div><div className="flex justify-between text-sm font-semibold"><span>Balance</span><span>{money(Number(offer.balance))}</span></div></div></div>
    {offer.notes&&<div className="mt-6 rounded-xl bg-muted/40 p-4"><h2 className="text-sm font-semibold">Notes</h2><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{offer.notes}</p></div>}{offer.terms&&<div className="mt-4 rounded-xl border p-4"><h2 className="text-sm font-semibold">Terms</h2><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{offer.terms}</p></div>}
    {offer.expires_at&&<p className="mt-5 text-xs text-muted-foreground">Offer expires {new Date(offer.expires_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Nairobi"})} EAT.</p>}
    {offer.status==="sent"&&!expired&&<div className="mt-7 flex flex-wrap gap-3"><Button disabled={busy} onClick={()=>void respond("accepted")}>Accept offer</Button><Button variant="outline" disabled={busy} onClick={()=>void respond("declined")}>Decline</Button></div>}
    {offer.status==="accepted"||offer.status==="partially_paid"?<div className="mt-7 rounded-2xl border p-5"><h2 className="font-semibold">Pay securely</h2><p className="mt-1 text-sm text-muted-foreground">Choose M-PESA or PayPal. PayPal supports eligible cards through its hosted checkout. You can pay the full balance or make a partial payment.</p><div className="mt-4 grid gap-3"><p className="text-xs text-muted-foreground">The payment prompt will go to the phone number saved with this offer.</p><label className="text-xs font-medium">Amount (KES)<Input value={amount} onChange={event=>setAmount(event.target.value)} inputMode="numeric" placeholder={String(offer.balance)} className="mt-2"/></label></div><div className="mt-4 flex flex-col gap-2 sm:flex-row"><Button disabled={busy||expired||Number(offer.balance)<=0} onClick={()=>void pay()} className="w-full sm:w-auto"><><PaymentProviderMark provider="mpesa" />{busy?"Please wait…":"Send M-PESA prompt"}</></Button><Button variant="outline" disabled={paypalBusy||expired||Number(offer.balance)<=0} onClick={()=>void payPal()} className="w-full sm:w-auto"><><PaymentProviderMark provider="paypal" />{paypalBusy?"Opening PayPal…":"Pay with PayPal / Card"}</></Button>{paypalSessionId&&<Button type="button" variant="outline" disabled={paypalBusy} onClick={()=>void verifyPayPalSession(paypalSessionId)} className="w-full sm:w-auto">{paypalBusy?"Checking PayPal…":"Check PayPal status again"}</Button>}</div></div>:null}
    {(offer.payments as any[]).length>0&&<div className="mt-7 rounded-2xl border p-5"><h2 className="font-semibold">Confirmed payment history</h2><div className="mt-3 divide-y">{(offer.payments as any[]).map((payment,index)=><div key={payment.mpesa_receipt||index} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><div><p className="font-medium">{payment.mpesa_receipt||payment.method||"Payment"}</p><p className="mt-1 text-xs text-muted-foreground">{payment.paid_at?new Date(payment.paid_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Nairobi"}):"Confirmed"}</p></div><p className="font-semibold">{money(Number(payment.amount))}</p></div>)}</div></div>}
    {offer.status==="paid"&&<p className="mt-7 rounded-xl bg-muted p-4 text-sm font-semibold">This offer has been fully paid. Thank you.</p>}
    {offer.status==="declined"&&<p className="mt-7 rounded-xl bg-muted p-4 text-sm">You declined this offer.</p>}
    {expired&&<p className="mt-5 text-sm text-destructive">This offer has expired. Please contact the studio.</p>}
    <div className="mt-8 border-t pt-5 text-xs text-muted-foreground">M-PESA payments are confirmed by Safaricom. PayPal payments are confirmed by PayPal after server-side capture verification. Keep your payment confirmation for your records.</div></div>
  </section></main>;
}
