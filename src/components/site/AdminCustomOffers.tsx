import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2, RefreshCw, ReceiptText, Send, CheckCircle2, Clock3 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { createCustomOfferSale, getCustomOfferSaleStatus } from "@/lib/custom-offer-sales.functions";
import { useServerFn } from "@tanstack/react-start";

const money = (value: number) => "KES " + value.toLocaleString("en-KE");
type Method = "mpesa" | "cash" | "direct_till";
type ServiceItem = { id: number; description: string; quantity: string; unitPrice: string };

export function AdminCustomOffers() {
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [items, setItems] = useState<ServiceItem[]>([{ id: 1, description: "", quantity: "1", unitPrice: "" }]);
  const [nextItemId, setNextItemId] = useState(2);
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
  const rowTotal = (item: ServiceItem) => (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
  const subtotal = items.reduce((sum, item) => sum + rowTotal(item), 0);
  const discountValue = Number(discount) || 0;
  const total = subtotal - discountValue;

  function updateItem(id: number, field: "description" | "quantity" | "unitPrice", value: string) {
    setItems(current => current.map(item => item.id === id ? { ...item, [field]: value } : item));
  }
  function addItem() {
    setItems(current => [...current, { id: nextItemId, description: "", quantity: "1", unitPrice: "" }]);
    setNextItemId(current => current + 1);
  }
  function removeItem(id: number) {
    setItems(current => current.length > 1 ? current.filter(item => item.id !== id) : current);
  }

  async function submit() {
    const validItems = items.every(item =>
      item.description.trim().length > 0 &&
      Number.isSafeInteger(Number(item.quantity)) && Number(item.quantity) > 0 &&
      Number.isSafeInteger(Number(item.unitPrice)) && Number(item.unitPrice) > 0
    );
    if (!validItems || !Number.isSafeInteger(subtotal) || subtotal < 1 || subtotal > 250000 ||
        !Number.isSafeInteger(discountValue) || discountValue < 0 || total < 1) {
      toast.error("Complete every service row with a description, whole-number quantity and unit price. Check the discount and total.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) { toast.error("Enter a valid client email address for the receipt."); return; }
    if (method === "mpesa" && !mpesaPhone.trim()) { toast.error("Enter the customer's M-PESA number."); return; }
    if (method === "direct_till" && tillReference.trim().length < 4) { toast.error("Enter the M-PESA transaction code."); return; }
    setBusy(true);
    try {
      const result = await createSale({ data: {
        clientName: clientName.trim(), clientPhone: clientPhone.trim() || undefined, clientEmail: clientEmail.trim(),
        items: items.map(item => ({ description: item.description.trim(), quantity: Number(item.quantity), unitPrice: Number(item.unitPrice) })),
        discountKes: discountValue, paymentMethod: method,
        ...(method === "mpesa" ? { mpesaPhone: mpesaPhone.trim() } : {}),
        ...(method === "direct_till" ? { tillReference: tillReference.trim() } : {}),
      } });
      setSaleId(result.saleId);
      await sales.refetch();
      toast.success(result.status === "paid" ? "Custom offer recorded as paid." : "M-PESA prompt sent. Waiting for confirmation.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not create the custom offer."); }
    finally { setBusy(false); }
  }

  function reset() {
    setSaleId(null); setClientName(""); setClientPhone(""); setClientEmail("");
    setItems([{ id: 1, description: "", quantity: "1", unitPrice: "" }]); setNextItemId(2);
    setDiscount("0"); setMethod("mpesa"); setMpesaPhone(""); setTillReference("");
  }

  const paid = status.data?.paid;
  const receiptMessage = status.data ? [
    "MUCHERA ORIGIN — PAYMENT RECEIPT",
    "Reference: " + status.data.offer_number,
    "Client: " + status.data.client_name,
    ...(status.data.line_items ?? []).map((item: any) => item.description + " | Qty " + item.quantity + " | " + money(Number(item.unitPrice)) + " | " + money(Number(item.quantity) * Number(item.unitPrice))),
    "Subtotal: " + money(Number(status.data.subtotal)),
    "Discount: " + money(Number(status.data.discount)),
    "TOTAL PAID: " + money(Number(status.data.amount_kes)),
    "Payment: " + String(status.data.payment_method).replaceAll("_", " ").toUpperCase(),
    status.data.payment?.mpesa_receipt ? "M-PESA Code: " + status.data.payment.mpesa_receipt : status.data.payment_reference ? "Till Ref: " + status.data.payment_reference : "",
    "Thank you for choosing Muchera Origin.",
  ].filter(Boolean).join("\n") : "";

  return <section>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">CLIENT BILLING / QUICK CHECKOUT</p><h2 className="mt-1 font-display text-2xl">Custom Offers</h2><p className="mt-1 text-sm text-muted-foreground">Build a one-off service bill with multiple line items and collect payment.</p></div>
      <Button variant="outline" size="pill" onClick={() => void status.refetch()} disabled={!saleId}><RefreshCw className="mr-2 h-4 w-4"/>Refresh payment</Button>
    </div>
    {!saleId ? <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(18rem,.9fr)]">
      <div className="rounded-2xl border bg-card p-5 sm:p-6">
        <h3 className="font-semibold">New custom offer</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium">Client name (optional)<input value={clientName} onChange={e=>setClientName(e.target.value)} placeholder="Client" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
          <label className="text-xs font-medium">Client phone / WhatsApp<input value={clientPhone} onChange={e=>setClientPhone(e.target.value)} placeholder="07XX XXX XXX" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
          <label className="text-xs font-medium sm:col-span-2">Client email <span className="text-muted-foreground">(receipt will be sent here)</span><input type="email" required value={clientEmail} onChange={e=>setClientEmail(e.target.value)} placeholder="client@example.com" autoComplete="email" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
        </div>
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h4 className="text-sm font-semibold">Services / items</h4><p className="mt-1 text-xs text-muted-foreground">Add each service separately. Row totals and subtotal update automatically.</p></div><Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="mr-1.5 h-4 w-4"/>Add row</Button></div>
          <div className="overflow-hidden rounded-xl border">
            <div className="hidden grid-cols-[minmax(0,1fr)_5rem_7rem_7.5rem_2.5rem] gap-2 bg-muted/50 px-3 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground md:grid"><span>Description</span><span>Qty</span><span>Unit price</span><span className="text-right">Row total</span><span/></div>
            <div className="divide-y">
              {items.map((item,index)=><div key={item.id} className="grid grid-cols-2 gap-2 p-3 md:grid-cols-[minmax(0,1fr)_5rem_7rem_7.5rem_2.5rem] md:items-center">
                <label className="col-span-2 text-[11px] font-medium text-muted-foreground md:col-span-1 md:text-foreground"><span className="md:hidden">Description</span><input value={item.description} onChange={e=>updateItem(item.id,"description",e.target.value)} placeholder={`Service description ${index+1}`} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm md:mt-0"/></label>
                <label className="text-[11px] font-medium text-muted-foreground md:text-foreground"><span className="md:hidden">Quantity</span><input type="number" min="1" step="1" value={item.quantity} onChange={e=>updateItem(item.id,"quantity",e.target.value)} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm md:mt-0"/></label>
                <label className="text-[11px] font-medium text-muted-foreground md:text-foreground"><span className="md:hidden">Unit price (KES)</span><input type="number" min="1" step="1" value={item.unitPrice} onChange={e=>updateItem(item.id,"unitPrice",e.target.value)} placeholder="0" className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm md:mt-0"/></label>
                <div className="col-span-2 flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm md:col-span-1 md:justify-end md:bg-transparent md:px-0"><span className="text-xs text-muted-foreground md:hidden">Row total</span><span className="font-semibold tabular-nums">{money(rowTotal(item))}</span></div>
                <div className="col-span-2 flex justify-end md:col-span-1"><Button type="button" variant="ghost" size="icon" aria-label={`Remove service row ${index+1}`} disabled={items.length===1} onClick={()=>removeItem(item.id)}><Trash2 className="h-4 w-4"/></Button></div>
              </div>)}
            </div>
            <div className="border-t bg-muted/30 px-3 py-3"><div className="flex justify-between text-sm font-semibold"><span>Subtotal</span><span className="tabular-nums">{money(subtotal)}</span></div></div>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium">Discount (KES)<input type="number" min="0" step="1" value={discount} onChange={e=>setDiscount(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
          <div className="flex items-end"><div className="w-full rounded-xl bg-muted/50 p-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(subtotal)}</span></div><div className="mt-1 flex justify-between"><span className="text-muted-foreground">Discount</span><span>−{money(discountValue)}</span></div><div className="mt-2 flex justify-between border-t pt-2 text-base font-bold"><span>Total to collect</span><span>{money(Math.max(0,total))}</span></div></div></div>
        </div>
      </div>
      <aside className="rounded-2xl border bg-card p-5 sm:p-6">
        <h3 className="font-semibold">Payment method</h3>
        <div className="mt-3 grid grid-cols-3 gap-2">{(["mpesa","cash","direct_till"] as const).map(value=><button key={value} type="button" onClick={()=>setMethod(value)} className={`rounded-xl border px-2 py-3 text-xs font-semibold capitalize ${method===value?"border-primary bg-primary/10 text-primary":"hover:bg-muted"}`}>{value==="mpesa"?"M-PESA":value==="cash"?"Cash":"Direct Till"}</button>)}</div>
        {method==="mpesa" ? <label className="mt-4 block text-xs font-medium">M-PESA phone number<input value={mpesaPhone} onChange={e=>setMpesaPhone(e.target.value)} placeholder="07XX XXX XXX" inputMode="tel" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label> : method==="direct_till" ? <label className="mt-4 block text-xs font-medium">M-PESA transaction code<input value={tillReference} onChange={e=>setTillReference(e.target.value.toUpperCase())} placeholder="e.g. QWE123ABC" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label> : <p className="mt-4 rounded-xl border p-3 text-xs text-muted-foreground">Record the cash payment as received. Only use this after the client has paid.</p>}
        <Button className="mt-5 w-full" disabled={busy||total<1||!clientEmail.trim()||items.some(item=>!item.description.trim()||!Number(item.unitPrice)||!Number(item.quantity))} onClick={()=>void submit()}>{busy?"Processing…":method==="mpesa"?"Send M-PESA STK Prompt":"Record Paid Custom Offer"}</Button>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">M-PESA offers are marked paid only after the Safaricom callback and STK query confirm the exact amount and phone number.</p>
      </aside>
    </div> : <div className="max-w-3xl rounded-2xl border bg-card p-5 sm:p-6">
      {status.isLoading ? <p className="text-sm text-muted-foreground">Loading payment status…</p> : status.isError ? <p role="alert" className="text-sm text-destructive">Could not load this custom offer. Refresh to try again.</p> : status.data ? <>
        <div className={`rounded-xl border p-4 ${paid?"border-emerald-500/40 bg-emerald-500/5":"border-amber-500/40 bg-amber-500/5"}`}>
          <div className="flex items-center gap-2 font-semibold">{paid?<CheckCircle2 className="h-5 w-5 text-emerald-600"/>:<Clock3 className="h-5 w-5 text-amber-600"/>}{paid?"Payment received":status.data.status==="payment_failed"?"Payment not completed":"Waiting for client to enter M-PESA PIN…"}</div>
          <p className="mt-1 text-sm text-muted-foreground">{status.data.client_name} · {money(Number(status.data.amount_kes))}</p>
          {status.data.client_email && <p className="mt-1 text-xs text-muted-foreground">Receipt email: {status.data.client_email} · {status.data.receipt_email_status === "sent" ? "Sent" : status.data.receipt_email_status === "failed" ? "Sending failed" : status.data.receipt_email_status === "suppressed" ? "Recipient suppressed" : "Pending"}</p>}
          {status.data.status === "payment_failed" && status.data.payment?.result_description && <p className="mt-2 text-sm text-destructive">M-PESA response: {status.data.payment.result_description}</p>}
        </div>
        <div className="mt-4 rounded-xl border p-4" id="custom-offer-receipt">
          <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><img src="/muchera-logo.svg" alt="Muchera Origin logo" className="h-16 w-16 shrink-0 bg-black object-contain print:h-20 print:w-20"/><div><p className="text-xs font-semibold tracking-widest text-foreground">MUCHERA ORIGIN</p><p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">Digital Creative Services | Nairobi, Kenya</p><h3 className="mt-2 font-semibold">Payment receipt</h3></div></div><p className="text-xs text-muted-foreground">{status.data.offer_number}</p></div>
          <p className="mt-3 text-sm font-medium">{status.data.client_name}</p>
          <div className="mt-4 overflow-hidden rounded-lg border text-sm"><div className="grid grid-cols-[minmax(0,1fr)_3rem_6rem_6.5rem] gap-2 bg-muted/50 px-3 py-2 text-[10px] font-semibold uppercase"><span>Description</span><span>Qty</span><span>Rate</span><span className="text-right">Total</span></div>{(status.data.line_items ?? []).map((item:any,index:number)=><div key={index} className="grid grid-cols-[minmax(0,1fr)_3rem_6rem_6.5rem] gap-2 border-t px-3 py-2"><span>{item.description}</span><span>{item.quantity}</span><span>{money(Number(item.unitPrice))}</span><span className="text-right">{money(Number(item.quantity)*Number(item.unitPrice))}</span></div>)}</div>
          <div className="mt-4 space-y-2 border-t pt-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{money(Number(status.data.subtotal))}</span></div><div className="flex justify-between"><span>Discount</span><span>−{money(Number(status.data.discount))}</span></div><div className="flex justify-between border-t pt-3 text-base font-bold"><span>{paid?"Total paid":"Total due"}</span><span>{money(Number(status.data.amount_kes))}</span></div><div className="flex justify-between text-xs text-muted-foreground"><span>Payment method</span><span className="capitalize">{String(status.data.payment_method).replaceAll("_"," ")}</span></div>{status.data.payment?.mpesa_receipt&&<div className="flex justify-between text-xs"><span>M-PESA receipt</span><span>{status.data.payment.mpesa_receipt}</span></div>}{status.data.payment_reference&&<div className="flex justify-between text-xs"><span>Till reference</span><span>{status.data.payment_reference}</span></div>}</div>
          {!paid&&<p className="mt-3 text-xs text-muted-foreground">Do not mark this M-PESA sale as paid until the callback and transaction query confirm it.</p>}
        </div>
        {paid&&<div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" onClick={()=>window.print()}><ReceiptText className="mr-2 h-4 w-4"/>Print / Save PDF receipt</Button>{status.data.client_phone&&<Button variant="outline" onClick={()=>window.open("https://wa.me/"+String(status.data.client_phone).replace(/\D/g,"")+"?text="+encodeURIComponent(receiptMessage),"_blank","noopener,noreferrer")}><Send className="mr-2 h-4 w-4"/>Send receipt via WhatsApp</Button>}</div>}
        <Button className="mt-5 w-full sm:w-auto" onClick={reset}>New Custom Offer</Button>
      </> : null}
    </div>}
    <div className="mt-8 grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Custom offer sales</p><p className="mt-2 font-display text-2xl">{sales.data?.length ?? 0}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Confirmed revenue</p><p className="mt-2 font-display text-2xl">{money((sales.data ?? []).filter(row => row.status === "paid").reduce((sum, row) => sum + Number(row.amount_kes), 0))}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Awaiting M-PESA</p><p className="mt-2 font-display text-2xl">{(sales.data ?? []).filter(row => row.status === "pending_payment").length}</p></div>
    </div>
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display text-xl">Recent custom offers</h3><p className="mt-1 text-xs text-muted-foreground">Service charges and their payment status.</p></div><Button variant="outline" size="sm" onClick={() => void sales.refetch()}><RefreshCw className="mr-2 h-4 w-4"/>Refresh</Button></div>
      {sales.isLoading ? <p className="mt-3 text-sm text-muted-foreground">Loading sales…</p> : sales.isError ? <p role="alert" className="mt-3 text-sm text-destructive">Could not load custom offer history. Apply the quick checkout migration first.</p> : !sales.data?.length ? <p className="mt-3 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">No custom offers recorded yet.</p> : <div className="mt-3 overflow-hidden rounded-xl border"><div className="grid grid-cols-[1fr_auto] gap-3 bg-muted/40 px-4 py-3 text-xs font-semibold"><span>CLIENT / SERVICE</span><span>AMOUNT</span></div>{sales.data.map(row => <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t px-4 py-3 text-sm"><div className="min-w-0"><p className="font-medium">{row.client_name} · {row.offer_number}</p><p className="mt-1 truncate text-xs text-muted-foreground">{row.service_description}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(row.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })} · {String(row.payment_method).replaceAll("_", " ")} · {String(row.status).replaceAll("_", " ")}</p></div><p className="font-semibold tabular-nums">{money(Number(row.amount_kes))}</p></div>)}</div>}
    </div>
    <style>{`@media print { body * { visibility:hidden !important; } #custom-offer-receipt, #custom-offer-receipt * { visibility:visible !important; } #custom-offer-receipt { position:absolute; inset:0; width:100%; border:0; } }`}</style>
  </section>;
}
