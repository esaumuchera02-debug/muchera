import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, Plus, RefreshCw, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { createCustomOffer } from "@/lib/custom-offers.functions";

const money = (value:number) => "KES " + value.toLocaleString("en-KE");
type DraftItem = { description:string; quantity:string; unitPrice:string };
export function AdminCustomOffers() {
  const [creating,setCreating]=useState(false);
  const [clientName,setClientName]=useState("");
  const [clientEmail,setClientEmail]=useState("");
  const [clientPhone,setClientPhone]=useState("");
  const [title,setTitle]=useState("");
  const [description,setDescription]=useState("");
  const [discount,setDiscount]=useState("0");
  const [deposit,setDeposit]=useState("0");
  const [notes,setNotes]=useState("");
  const [terms,setTerms]=useState("");
  const [expiresAt,setExpiresAt]=useState("");
  const [items,setItems]=useState<DraftItem[]>([{description:"",quantity:"1",unitPrice:""}]);
  const [lastLink,setLastLink]=useState("");
  const payments=useQuery({queryKey:["admin","custom-offer-payments"],queryFn:async()=>{const {data,error}=await (supabase as any).from("custom_offer_payments").select("id,offer_id,amount,status,phone,mpesa_receipt,paid_at,created_at").order("created_at",{ascending:false}).limit(200);if(error)throw error;return data as any[];},refetchInterval:20000});
  const offers=useQuery({queryKey:["admin","custom-offers"],queryFn:async()=>{
    const {data,error}=await (supabase as any).from("custom_offers").select("id,offer_number,client_name,client_email,title,total_amount,status,created_at,expires_at").order("created_at",{ascending:false}).limit(100);
    if(error)throw error; return data as any[];
  },refetchInterval:20000});
  const subtotal=items.reduce((sum,item)=>sum+(Number(item.quantity)||0)*(Number(item.unitPrice)||0),0);
  const total=subtotal-(Number(discount)||0);
  async function createOffer(){
    if(!clientName.trim()||!clientEmail.trim()||!clientPhone.trim()||!title.trim()||items.some(item=>!item.description.trim()||Number(item.quantity)<1||!Number.isSafeInteger(Number(item.quantity))||!Number.isSafeInteger(Number(item.unitPrice))||Number(item.unitPrice)<0)){toast.error("Complete the client details and every line item.");return;}
    setCreating(true);
    try{
      const result=await createCustomOffer({data:{clientName,clientEmail,clientPhone,title,description,items:items.map(item=>({description:item.description,quantity:Number(item.quantity),unitPrice:Number(item.unitPrice)})),discount:Number(discount)||0,depositAmount:Number(deposit)||0,notes,terms,expiresAt:expiresAt?new Date(expiresAt).toISOString():null}});
      setLastLink(result.url); await offers.refetch(); toast.success("Custom offer created and emailed to the client.");
      setClientName("");setClientEmail("");setClientPhone("");setTitle("");setDescription("");setDiscount("0");setDeposit("0");setNotes("");setTerms("");setExpiresAt("");setItems([{description:"",quantity:"1",unitPrice:""}]);
    }catch(error){toast.error(error instanceof Error?error.message:"Could not create the offer.");}
    finally{setCreating(false);}
  }
  return <section>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">CLIENT BILLING / DIRECT OFFERS</p><h2 className="mt-1 font-display text-2xl">Custom Offers</h2><p className="mt-1 text-sm text-muted-foreground">Create a tailored quote, share a private link and collect verified M-PESA payments.</p></div><Button variant="outline" size="pill" onClick={()=>void offers.refetch()}><RefreshCw className="mr-2 h-4 w-4"/>Refresh</Button></div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(18rem,.9fr)]">
      <div className="rounded-2xl border bg-card p-5 sm:p-6"><h3 className="font-semibold">Create an offer</h3><div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium">Client name<input value={clientName} onChange={e=>setClientName(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
        <label className="text-xs font-medium">Client email<input type="email" value={clientEmail} onChange={e=>setClientEmail(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
        <label className="text-xs font-medium">M-PESA phone<input value={clientPhone} onChange={e=>setClientPhone(e.target.value)} placeholder="07XXXXXXXX" className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
        <label className="text-xs font-medium">Offer title<input value={title} onChange={e=>setTitle(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border bg-background px-3 text-sm"/></label>
      </div>
      <label className="mt-3 block text-xs font-medium">Scope / description<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} className="mt-1.5 w-full rounded-xl border bg-background p-3 text-sm"/></label>
      <div className="mt-5 flex items-center justify-between"><h4 className="text-sm font-semibold">Line items</h4><Button type="button" size="sm" variant="outline" onClick={()=>setItems(current=>[...current,{description:"",quantity:"1",unitPrice:""}])}><Plus className="mr-1 h-4 w-4"/>Add item</Button></div>
      <div className="mt-3 space-y-2">{items.map((item,index)=><div key={index} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-[minmax(0,1fr)_5rem_7rem_auto]"><input aria-label="Item description" placeholder="Service or deliverable" value={item.description} onChange={e=>setItems(current=>current.map((v,i)=>i===index?{...v,description:e.target.value}:v))} className="h-10 min-w-0 rounded-lg border bg-background px-3 text-sm"/><input aria-label="Quantity" type="number" min="1" value={item.quantity} onChange={e=>setItems(current=>current.map((v,i)=>i===index?{...v,quantity:e.target.value}:v))} className="h-10 rounded-lg border bg-background px-2 text-sm"/><input aria-label="Unit price in KES" type="number" min="0" value={item.unitPrice} onChange={e=>setItems(current=>current.map((v,i)=>i===index?{...v,unitPrice:e.target.value}:v))} placeholder="KES each" className="h-10 rounded-lg border bg-background px-2 text-sm"/><Button type="button" variant="ghost" size="sm" disabled={items.length===1} onClick={()=>setItems(current=>current.filter((_,i)=>i!==index))}>Remove</Button></div>)}</div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium">Discount (KES)<input type="number" min="0" value={discount} onChange={e=>setDiscount(e.target.value)} className="mt-1.5 h-10 w-full rounded-xl border bg-background px-3 text-sm"/></label><label className="text-xs font-medium">Suggested deposit (KES)<input type="number" min="0" value={deposit} onChange={e=>setDeposit(e.target.value)} className="mt-1.5 h-10 w-full rounded-xl border bg-background px-3 text-sm"/></label><label className="text-xs font-medium">Offer expiry<input type="datetime-local" value={expiresAt} onChange={e=>setExpiresAt(e.target.value)} className="mt-1.5 h-10 w-full rounded-xl border bg-background px-3 text-sm"/></label></div>
      <label className="mt-3 block text-xs font-medium">Client notes<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={2} className="mt-1.5 w-full rounded-xl border bg-background p-3 text-sm"/></label><label className="mt-3 block text-xs font-medium">Terms & conditions<textarea value={terms} onChange={e=>setTerms(e.target.value)} rows={2} className="mt-1.5 w-full rounded-xl border bg-background p-3 text-sm"/></label>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/50 p-4"><div><p className="text-xs text-muted-foreground">Offer total</p><p className="font-display text-2xl font-semibold">{money(Math.max(0,total))}</p></div><Button disabled={creating||total<=0||Number(discount)>subtotal||Number(deposit)>total} onClick={()=>void createOffer()}>{creating?"Creating…":"Create & email offer"}</Button></div>
      {lastLink&&<div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border p-3"><p className="min-w-0 flex-1 break-all text-xs">{lastLink}</p><Button size="sm" variant="outline" onClick={()=>{void navigator.clipboard.writeText(lastLink);toast.success("Offer link copied.");}}><Copy className="mr-1 h-4 w-4"/>Copy</Button><Button size="sm" variant="outline" onClick={()=>window.open(lastLink,"_blank","noopener,noreferrer")}><ExternalLink className="mr-1 h-4 w-4"/>Open</Button></div>}
      </div>
      <aside className="rounded-2xl border bg-card p-5 sm:p-6"><h3 className="font-semibold">Offer totals</h3><div className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(subtotal)}</span></div><div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>−{money(Number(discount)||0)}</span></div><div className="flex justify-between border-t pt-3 font-semibold"><span>Total</span><span>{money(Math.max(0,total))}</span></div><div className="flex justify-between text-xs text-muted-foreground"><span>Suggested deposit</span><span>{money(Number(deposit)||0)}</span></div></div><p className="mt-6 rounded-xl bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">The client receives a private link to review the scope, accept or decline, and pay any amount up to the outstanding balance using M-PESA. Payments count as revenue only after the Daraja callback and STK query confirm them.</p></aside>
    </div>
    <div className="mb-7 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Custom offer value</p><p className="mt-2 font-display text-2xl">{money((offers.data??[]).reduce((sum,row)=>sum+Number(row.total_amount),0))}</p></div><div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Confirmed payments</p><p className="mt-2 font-display text-2xl">{money((payments.data??[]).filter(row=>row.status==="paid").reduce((sum,row)=>sum+Number(row.amount),0))}</p></div><div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Pending prompts</p><p className="mt-2 font-display text-2xl">{(payments.data??[]).filter(row=>row.status==="pending").length}</p></div></div>
    <div className="mt-8"><h3 className="font-display text-xl">Recent offers</h3>{offers.isLoading?<p className="mt-3 text-sm text-muted-foreground">Loading offers…</p>:offers.isError?<p role="alert" className="mt-3 text-sm text-destructive">Could not load offers. Apply the Custom Offers database migration first.</p>:!offers.data?.length?<p className="mt-3 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">No custom offers yet.</p>:<div className="mt-3 grid gap-3">{offers.data.map(offer=><article key={offer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"><div className="min-w-0"><p className="text-xs text-muted-foreground">{offer.offer_number} · {new Date(offer.created_at).toLocaleDateString("en-KE")}</p><h4 className="mt-1 font-semibold">{offer.title}</h4><p className="mt-1 text-xs text-muted-foreground">{offer.client_name} · {offer.client_email}</p></div><div className="text-right"><p className="font-semibold">{money(Number(offer.total_amount))}</p><span className="text-xs capitalize text-muted-foreground">{offer.status.replace("_"," ")}</span></div></article>)}</div>}</div>
    <div className="mt-8"><h3 className="font-display text-xl">Payment history</h3>{payments.isLoading?<p className="mt-3 text-sm text-muted-foreground">Loading payment records…</p>:payments.isError?<p role="alert" className="mt-3 text-sm text-destructive">Payment history could not be loaded.</p>:!payments.data?.length?<p className="mt-3 text-sm text-muted-foreground">No payment attempts yet.</p>:<div className="mt-3 overflow-hidden rounded-xl border"><div className="grid grid-cols-[1fr_auto] gap-3 bg-muted/40 px-4 py-3 text-xs font-semibold"><span>PAYMENT / M-PESA RECEIPT</span><span>AMOUNT</span></div>{payments.data.map(row=><div key={row.id} className="grid grid-cols-[1fr_auto] items-center gap-3 border-t px-4 py-3 text-sm"><div className="min-w-0"><p className="font-medium">{row.mpesa_receipt||row.phone||"Payment attempt"}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(row.paid_at||row.created_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short"})} · {row.status}</p></div><p className="font-semibold tabular-nums">{money(Number(row.amount))}</p></div>)}</div>}</div>
  </section>;
}
