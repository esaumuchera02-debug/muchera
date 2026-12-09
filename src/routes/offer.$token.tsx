import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPublicCustomOffer, requestCustomOfferPayment, respondToCustomOffer } from "@/lib/custom-offers.functions";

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
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const offer = offerQuery.data;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["public-custom-offer", token] });
  async function respond(response: "accepted" | "declined") {
    setBusy(true);
    try { await respondToCustomOffer({ data: { token, response } }); toast.success(response === "accepted" ? "Offer accepted." : "Offer declined."); await refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not save your response."); }
    finally { setBusy(false); }
  }
  async function pay() {
    const normalized = phone.replace(/\D/g, "").replace(/^0/, "254").replace(/^\+/, "");
    const value = Number(amount);
    if (!/^254[17]\d{8}$/.test(normalized) || !Number.isSafeInteger(value) || value <= 0 || value > Number(offer?.balance)) { toast.error("Enter a valid Kenyan number and an amount within the outstanding balance."); return; }
    setBusy(true);
    try { await requestCustomOfferPayment({ data: { token, phone: normalized, amount: value } }); toast.success("M-PESA prompt sent. Complete it on your phone."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not send the M-PESA prompt."); }
    finally { setBusy(false); }
  }
  if (offerQuery.isLoading) return <main className="container-x py-20"><p className="text-sm text-muted-foreground">Loading your offer…</p></main>;
  if (offerQuery.isError || !offer) return <main className="container-x py-20"><section className="mx-auto max-w-xl rounded-3xl border bg-card p-8"><h1 className="font-display text-2xl">Offer unavailable</h1><p className="mt-2 text-sm text-muted-foreground">This private offer link may be invalid or expired. Contact Muchera Origin for help.</p></section></main>;
  const expired = !!offer.expires_at && new Date(offer.expires_at).getTime() < Date.now();
  return <main className="container-x min-h-screen py-10 sm:py-16"><section className="mx-auto max-w-3xl overflow-hidden rounded-3xl border bg-card shadow-sm">
    <div className="border-b bg-muted/30 p-6 sm:p-9"><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">MUCHERA ORIGIN · CUSTOM OFFER</p><h1 className="mt-3 font-display text-3xl sm:text-4xl">{offer.title}</h1><p className="mt-2 text-sm text-muted-foreground">Prepared for {offer.client_name} · {offer.offer_number}</p>{offer.description && <p className="mt-5 whitespace-pre-wrap text-sm leading-7">{offer.description}</p>}</div>
    <div className="p-6 sm:p-9"><div className="overflow-hidden rounded-2xl border"><div className="grid grid-cols-[1fr_auto] gap-3 border-b bg-muted/40 px-4 py-3 text-xs font-semibold"><span>DESCRIPTION</span><span>AMOUNT</span></div>{(offer.line_items as any[]).map((item,index)=><div key={index} className="grid grid-cols-[1fr_auto] gap-3 border-b px-4 py-4 text-sm"><div><p className="font-medium">{item.description}</p><p className="mt-1 text-xs text-muted-foreground">{item.quantity} × {money(Number(item.unitPrice))}</p></div><p className="font-medium tabular-nums">{money(Number(item.lineTotal ?? item.quantity * item.unitPrice))}</p></div>)}<div className="space-y-2 p-4 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(Number(offer.subtotal))}</span></div>{Number(offer.discount)>0&&<div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>−{money(Number(offer.discount))}</span></div>}<div className="flex justify-between border-t pt-3 text-base font-bold"><span>Total</span><span>{money(Number(offer.total_amount))}</span></div><div className="flex justify-between text-xs text-muted-foreground"><span>Paid</span><span>{money(Number(offer.paidAmount))}</span></div><div className="flex justify-between text-sm font-semibold"><span>Balance</span><span>{money(Number(offer.balance))}</span></div></div></div>
    {offer.notes&&<div className="mt-6 rounded-xl bg-muted/40 p-4"><h2 className="text-sm font-semibold">Notes</h2><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{offer.notes}</p></div>}{offer.terms&&<div className="mt-4 rounded-xl border p-4"><h2 className="text-sm font-semibold">Terms</h2><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{offer.terms}</p></div>}
    {offer.expires_at&&<p className="mt-5 text-xs text-muted-foreground">Offer expires {new Date(offer.expires_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Nairobi"})} EAT.</p>}
    {offer.status==="sent"&&!expired&&<div className="mt-7 flex flex-wrap gap-3"><Button disabled={busy} onClick={()=>void respond("accepted")}>Accept offer</Button><Button variant="outline" disabled={busy} onClick={()=>void respond("declined")}>Decline</Button></div>}
    {offer.status==="accepted"||offer.status==="partially_paid"?<div className="mt-7 rounded-2xl border p-5"><h2 className="font-semibold">Pay securely with M-PESA</h2><p className="mt-1 text-sm text-muted-foreground">You can pay the full balance or make a partial payment. A prompt will be sent to your phone.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium">M-PESA phone number<Input value={phone} onChange={event=>setPhone(event.target.value)} placeholder="07XXXXXXXX" className="mt-2"/></label><label className="text-xs font-medium">Amount (KES)<Input value={amount} onChange={event=>setAmount(event.target.value)} inputMode="numeric" placeholder={String(offer.balance)} className="mt-2"/></label></div><Button disabled={busy||expired||Number(offer.balance)<=0} onClick={()=>void pay()} className="mt-4 w-full sm:w-auto">{busy?"Please wait…":"Send M-PESA prompt"}</Button></div>:null}
    {(offer.payments as any[]).length>0&&<div className="mt-7 rounded-2xl border p-5"><h2 className="font-semibold">Confirmed payment history</h2><div className="mt-3 divide-y">{(offer.payments as any[]).map((payment,index)=><div key={payment.mpesa_receipt||index} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><div><p className="font-medium">{payment.mpesa_receipt||"M-PESA payment"}</p><p className="mt-1 text-xs text-muted-foreground">{payment.paid_at?new Date(payment.paid_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Nairobi"}):"Confirmed"}</p></div><p className="font-semibold">{money(Number(payment.amount))}</p></div>)}</div></div>}\n    {offer.status==="paid"&&<p className="mt-7 rounded-xl bg-muted p-4 text-sm font-semibold">This offer has been fully paid. Thank you.</p>}
    {offer.status==="declined"&&<p className="mt-7 rounded-xl bg-muted p-4 text-sm">You declined this offer.</p>}
    {expired&&<p className="mt-5 text-sm text-destructive">This offer has expired. Please contact the studio.</p>}
    <div className="mt-8 border-t pt-5 text-xs text-muted-foreground">Payments are confirmed only after Safaricom verifies the transaction. Keep your M-PESA confirmation message for your records.</div></div>
  </section></main>;
}
