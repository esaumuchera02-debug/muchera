import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { RefreshCw, ReceiptText, Send, CheckCircle2, Clock3 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { createCustomOfferSale, getCustomOfferSaleStatus } from "@/lib/custom-offer-sales.functions";
import { useServerFn } from "@tanstack/react-start";

const money = (value: number) => "KES " + value.toLocaleString("en-KE");
type Method = "mpesa" | "cash" | "direct_till";

export function AdminCustomOffers() {
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [discount, setDiscount] = useState("0");
  const [method, setMethod] = useState<Method>("mpesa");
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [tillReference, setTillReference] = useState("");
  const [saleId, setSaleId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const createSale = useServerFn(createCustomOfferSale);
  const fetchStatus = useServerFn(getCustomOfferSaleStatus);
  const sales = useQuery({
    queryKey: ["admin", "custom-offer-sales"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("custom_offer_sales").select("id,offer_number,client_name,service_description,amount_kes,payment_method,payment_reference,status,created_at").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data as any[];
    },
    refetchInterval: 20000,
  });
  const status = useQuery({
    queryKey: ["admin", "custom-offer-sale", saleId],
    enabled: !!saleId,
    queryFn: () => fetchStatus({ data: { saleId: saleId! } }),
    refetchInterval: query => query.state.data?.status === "pending_payment" ? 2500 : false,
  });
  const subtotal = Number(amount) || 0;
  const discountValue = Number(discount) || 0;
  const total = subtotal - discountValue;

  async function submit() {
    if (clientName.trim().length < 2 || serviceDescription.trim().length < 3 || !Number.isSafeInteger(subtotal) || subtotal < 1 || !Number.isSafeInteger(discountValue) || discountValue < 0 || total < 1) {
      toast.error("Enter the client, service description and valid amount/discount.");
      return;
    }
    if (method === "mpesa" && !mpesaPhone.trim()) { toast.error("Enter the customer's M-PESA number."); return; }
    if (method === "direct_till" && tillReference.trim().length < 4) { toast.error("Enter the M-PESA transaction code."); return; }
    setBusy(true);
    try {
      const result = await createSale({ data: {
        clientName: clientName.trim(), clientPhone: clientPhone.trim() || undefined,
        serviceDescription: serviceDescription.trim(), amountKes: subtotal, discountKes: discountValue,
        paymentMethod: method, ...(method === "mpesa" ? { mpesaPhone: mpesaPhone.trim() } : {}),
        ...(method === "direct_till" ? { tillReference: tillReference.trim() } : {}),
      } });
      setSaleId(result.saleId);
      toast.success(result.status === "paid" ? "Custom offer recorded as paid." : "M-PESA prompt sent. Waiting for confirmation.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not create the custom offer."); }
    finally { setBusy(false); }
  }

  function reset() {
    setSaleId(null); setClientName(""); setClientPhone(""); setServiceDescription(""); setAmount("");
    setDiscount("0"); setMethod("mpesa"); setMpesaPhone(""); setTillReference("");
  }

  const paid = status.data?.paid;
  const receiptMessage = status.data ? [
    "MUCHERA ORIGIN — PAYMENT RECEIPT",
    "Reference: " + status.data.offer_number,
    "Client: " + status.data.client_name,
    "Service: " + status.data.service_description,
    "Subtotal: " + money(Number(status.data.subtotal)),
    "Discount: " + money(Number(status.data.discount)),
    "TOTAL PAID: " + money(Number(status.data.amount_kes)),
    "Payment: " + String(status.data.payment_method).replaceAll("_", " ").toUpperCase(),
    status.data.payment?.mpesa_receipt ? "M-PESA Code: " + status.data.payment.mpesa_receipt : status.data.payment_reference ? "Till Ref: " + status.data.payment_reference : "",
    "Thank you for choosing Muchera Origin.",
  ].filter(Boolean).join("\n") : "";

  return <section>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">CLIENT BILLING / QUICK CHECKOUT</p><h2 className="mt-1 font-display text-2xl">Custom Offers</h2><p className="mt-1 text-sm text-muted-foreground">Create a one-off charge for a design, print, editing, branding or other creative service and record its payment.</p></div>
      <Button variant="outline" size="pill" onClick={() => void status.refetch()} disabled={!saleId}><RefreshCw className="mr-2 h-4 w-4"/>Refresh payment</Button>
    </div>
    {!saleId ? <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(18rem,.9fr)]">
      <div className="rounded-2xl border bg-card p-5 sm:p-6">
        <h3 className="font-semibold">New custom offer</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium">Client name<input value={clientName} onChange={e=>setClientName(e.target.value)} placeholder="Client name" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
          <label className="text-xs font-medium">Client phone / WhatsApp<input value={clientPhone} onChange={e=>setClientPhone(e.target.value)} placeholder="07XX XXX XXX" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
        </div>
        <label className="mt-4 block text-xs font-medium">Service / work description<textarea value={serviceDescription} onChange={e=>setServiceDescription(e.target.value)} rows={3} placeholder="e.g. Logo design, 3 social media posters, 60-second video edit…" className="mt-1.5 w-full rounded-xl border bg-background p-3 text-sm"/></label>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium">Amount (KES)<input type="number" min="1" step="1" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
          <label className="text-xs font-medium">Discount (KES)<input type="number" min="0" step="1" value={discount} onChange={e=>setDiscount(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
        </div>
        <div className="mt-5 rounded-xl bg-muted/50 p-4 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(subtotal)}</span></div>
          <div className="mt-2 flex justify-between"><span className="text-muted-foreground">Discount</span><span>−{money(discountValue)}</span></div>
          <div className="mt-3 flex justify-between border-t pt-3 text-base font-bold"><span>Total to collect</span><span>{money(Math.max(0,total))}</span></div>
        </div>
      </div>
      <aside className="rounded-2xl border bg-card p-5 sm:p-6">
        <h3 className="font-semibold">Payment method</h3>
        <div className="mt-3 grid grid-cols-3 gap-2">{(["mpesa","cash","direct_till"] as const).map(value=><button key={value} type="button" onClick={()=>setMethod(value)} className={`rounded-xl border px-2 py-3 text-xs font-semibold capitalize ${method===value?"border-primary bg-primary/10 text-primary":"hover:bg-muted"}`}>{value==="mpesa"?"M-PESA":value==="cash"?"Cash":"Direct Till"}</button>)}</div>
        {method==="mpesa" ? <label className="mt-4 block text-xs font-medium">M-PESA phone number<input value={mpesaPhone} onChange={e=>setMpesaPhone(e.target.value)} placeholder="07XX XXX XXX" inputMode="tel" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label> : method==="direct_till" ? <label className="mt-4 block text-xs font-medium">M-PESA transaction code<input value={tillReference} onChange={e=>setTillReference(e.target.value.toUpperCase())} placeholder="e.g. QWE123ABC" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label> : <p className="mt-4 rounded-xl border p-3 text-xs text-muted-foreground">Record the cash payment as received. Only use this after the client has paid.</p>}
        <Button className="mt-5 w-full" disabled={busy||total<1} onClick={()=>void submit()}>{busy?"Processing…":method==="mpesa"?"Send M-PESA STK Prompt":"Record Paid Custom Offer"}</Button>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">M-PESA offers are marked paid only after the Safaricom callback and STK query confirm the exact amount and phone number.</p>
      </aside>
    </div> : <div className="max-w-3xl rounded-2xl border bg-card p-5 sm:p-6">
      {status.isLoading ? <p className="text-sm text-muted-foreground">Loading payment status…</p> : status.isError ? <p role="alert" className="text-sm text-destructive">Could not load this custom offer. Refresh to try again.</p> : status.data ? <>
        <div className={`rounded-xl border p-4 ${paid?"border-emerald-500/40 bg-emerald-500/5":"border-amber-500/40 bg-amber-500/5"}`}>
          <div className="flex items-center gap-2 font-semibold">{paid?<CheckCircle2 className="h-5 w-5 text-emerald-600"/>:<Clock3 className="h-5 w-5 text-amber-600"/>}{paid?"Payment received":status.data.status==="payment_failed"?"Payment not completed":"Waiting for client to enter M-PESA PIN…"}</div>
          <p className="mt-1 text-sm text-muted-foreground">{status.data.client_name} · {money(Number(status.data.amount_kes))}</p>
        </div>
        <div className="mt-4 rounded-xl border p-4" id="custom-offer-receipt">
          <div className="flex justify-between gap-3"><div><p className="text-xs text-muted-foreground">MUCHERA ORIGIN</p><h3 className="mt-1 font-semibold">Payment receipt</h3></div><p className="text-xs text-muted-foreground">{status.data.offer_number}</p></div>
          <p className="mt-3 text-sm font-medium">{status.data.client_name}</p><p className="mt-1 text-sm text-muted-foreground">{status.data.service_description}</p>
          <div className="mt-4 space-y-2 border-t pt-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{money(Number(status.data.subtotal))}</span></div><div className="flex justify-between"><span>Discount</span><span>−{money(Number(status.data.discount))}</span></div><div className="flex justify-between border-t pt-3 text-base font-bold"><span>{paid?"Total paid":"Total due"}</span><span>{money(Number(status.data.amount_kes))}</span></div><div className="flex justify-between text-xs text-muted-foreground"><span>Payment method</span><span className="capitalize">{String(status.data.payment_method).replaceAll("_"," ")}</span></div>{status.data.payment?.mpesa_receipt&&<div className="flex justify-between text-xs"><span>M-PESA receipt</span><span>{status.data.payment.mpesa_receipt}</span></div>}{status.data.payment_reference&&<div className="flex justify-between text-xs"><span>Till reference</span><span>{status.data.payment_reference}</span></div>}</div>
          {!paid&&<p className="mt-3 text-xs text-muted-foreground">Do not mark this M-PESA sale as paid until the callback and transaction query confirm it.</p>}
        </div>
        {paid&&<div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" onClick={()=>window.print()}><ReceiptText className="mr-2 h-4 w-4"/>Print / Save PDF receipt</Button>{status.data.client_phone&&<Button variant="outline" onClick={()=>window.open("https://wa.me/"+String(status.data.client_phone).replace(/\D/g,"")+"?text="+encodeURIComponent(receiptMessage)," _blank".trim(),"noopener,noreferrer")}><Send className="mr-2 h-4 w-4"/>Send receipt via WhatsApp</Button>}</div>}
        <Button className="mt-5 w-full sm:w-auto" onClick={reset}>New Custom Offer</Button>
      </> : null}
    </div>}
    <style>{`@media print { body * { visibility:hidden !important; } #custom-offer-receipt, #custom-offer-receipt * { visibility:visible !important; } #custom-offer-receipt { position:absolute; inset:0; width:100%; border:0; } }`}</style>
  </section>;
}
