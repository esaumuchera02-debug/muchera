import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { RefreshCw, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { listAdminRefundData, createAdminRefundRequest, updateAdminRefundRequest } from "@/lib/refunds.functions";

type Ledger = "print" | "project" | "sale" | "offer" | "paypal";
type RefundStatus = "requested" | "approved" | "processing" | "succeeded" | "failed" | "rejected";
const money = (value: number) => "KES " + Number(value || 0).toLocaleString("en-KE");
const statusLabel: Record<RefundStatus,string> = { requested:"Requested", approved:"Approved", processing:"Processing", succeeded:"Refunded", failed:"Failed", rejected:"Rejected" };

export function AdminRefunds() {
  const qc = useQueryClient();
  const load = useServerFn(listAdminRefundData);
  const create = useServerFn(createAdminRefundRequest);
  const update = useServerFn(updateAdminRefundRequest);
  const query = useQuery({ queryKey:["admin-refund-data"], queryFn:()=>load({data:{}}), refetchInterval:30000 });
  const [ledger,setLedger] = useState<Ledger>("print");
  const [paymentId,setPaymentId] = useState("");
  const [amount,setAmount] = useState("");
  const [reason,setReason] = useState("");
  const [method,setMethod] = useState<"mpesa"|"bank_transfer"|"cash"|"paypal"|"direct_till">("mpesa");
  const [note,setNote] = useState("");
  const [busy,setBusy] = useState<string|null>(null);
  const [refs,setRefs] = useState<Record<string,string>>({});
  const [notes,setNotes] = useState<Record<string,string>>({});
  const [creditNotes,setCreditNotes] = useState<Record<string,boolean>>({});
  const payments = query.data?.payments ?? [];
  const selected = payments.find((row:any)=>row.ledger===ledger && row.id===paymentId);
  const refunds = query.data?.refunds ?? [];
  async function refresh(){await qc.invalidateQueries({queryKey:["admin-refund-data"]});}
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!selected){toast.error("Choose a confirmed paid payment.");return;}
    setBusy("create");
    try{
      await create({data:{ledger,paymentId,amount:Number(amount),reason,method,note:note||undefined}});
      toast.success("Refund request recorded. No money has been sent yet.");
      setAmount("");setReason("");setNote("");setPaymentId("");
      await refresh();
    }catch(error){toast.error(error instanceof Error?error.message:"Refund request could not be created.");}
    finally{setBusy(null);}
  }
  async function change(refundId:string,status:RefundStatus){
    setBusy(refundId);
    try{
      await update({data:{refundId,status,externalReference:refs[refundId]||undefined,note:notes[refundId]||undefined,issueCreditNote:!!creditNotes[refundId]}});
      toast.success(status==="succeeded"?"Refund marked successful with the supplied confirmation reference.":"Refund status updated.");
      await refresh();
    }catch(error){toast.error(error instanceof Error?error.message:"Refund could not be updated.");}
    finally{setBusy(null);}
  }
  return <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">PAYMENT OPERATIONS</p><h2 className="mt-1 font-display text-2xl">Refunds & credit notes</h2><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Create a refund record against a confirmed payment, track the external refund, and issue a credit note after confirmation. This screen does not send money to a provider.</p></div><Button type="button" variant="outline" size="pill" onClick={()=>void query.refetch()} disabled={query.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${query.isFetching?"animate-spin":""}`}/>Refresh</Button></div>
    {query.isError&&<p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">Refund records could not be loaded. Apply the refund migration and check admin permissions.</p>}
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border bg-card p-4 sm:p-5">
      <div><h3 className="font-semibold">Record a refund request</h3><p className="mt-1 text-xs text-muted-foreground">Only completed paid transactions are eligible. Multiple refunds cannot exceed the original payment.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm"><span className="font-medium">Payment ledger</span><select value={ledger} onChange={e=>{setLedger(e.target.value as Ledger);setPaymentId("");}} className="h-10 w-full rounded-md border border-input bg-background px-3"><option value="print">Print order</option><option value="project">Project invoice</option><option value="sale">Walk-in sale</option><option value="offer">Custom offer</option><option value="paypal">PayPal capture</option></select></label>
        <label className="space-y-1 text-sm"><span className="font-medium">Paid transaction</span><select required value={paymentId} onChange={e=>{setPaymentId(e.target.value);const row=payments.find((p:any)=>p.id===e.target.value&&p.ledger===ledger);setAmount(row?String(row.amount):"");setMethod(ledger==="paypal"?"paypal":"mpesa");}} className="h-10 w-full rounded-md border border-input bg-background px-3"><option value="">Select a payment</option>{payments.filter((p:any)=>p.ledger===ledger).map((p:any)=><option key={p.id} value={p.id}>{p.reference} · {money(p.amount)}{p.detail?" · "+p.detail:""}</option>)}</select></label>
        <label className="space-y-1 text-sm"><span className="font-medium">Refund amount (KES)</span><Input type="number" min="0.01" step="0.01" max={selected?.amount} value={amount} onChange={e=>setAmount(e.target.value)} required placeholder="Amount to refund"/></label>
        <label className="space-y-1 text-sm"><span className="font-medium">Refund method</span><select value={method} onChange={e=>setMethod(e.target.value as any)} className="h-10 w-full rounded-md border border-input bg-background px-3"><option value="mpesa">M-PESA</option><option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option><option value="direct_till">Direct Till</option><option value="paypal">PayPal</option></select></label>
      </div>
      {selected&&<p className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">Original payment: {money(selected.amount)} · Provider reference: {selected.providerReference||"Not available"}</p>}
      <label className="space-y-1 text-sm"><span className="font-medium">Reason</span><Textarea value={reason} onChange={e=>setReason(e.target.value)} minLength={5} maxLength={1000} required rows={2} placeholder="Why is this refund being issued?"/></label>
      <label className="space-y-1 text-sm"><span className="font-medium">Internal note (optional)</span><Textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1000} rows={2} placeholder="Internal handling notes"/></label>
      <div className="flex justify-end"><Button type="submit" disabled={busy!==null||!selected||!amount||Number(amount)<=0}>{busy==="create"?"Recording…":"Create refund request"}</Button></div>
    </form>
    <div className="space-y-3"><div><h3 className="font-semibold">Refund queue</h3><p className="mt-1 text-xs text-muted-foreground">{refunds.length} recorded request(s). Success requires an external confirmation reference.</p></div>
      {query.isLoading?<p className="rounded-xl border p-5 text-sm text-muted-foreground">Loading refunds…</p>:refunds.length===0?<p className="rounded-xl border border-dashed p-7 text-center text-sm text-muted-foreground">No refund requests have been recorded.</p>:refunds.map((r:any)=><article key={r.id} className="space-y-3 rounded-2xl border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold">{money(Number(r.amount))} · {r.ledger} payment</p><p className="mt-1 break-all text-xs text-muted-foreground">{r.payment_id}</p><p className="mt-1 text-sm">{r.reason}</p><p className="mt-1 text-xs text-muted-foreground">{r.refund_method.replaceAll("_"," ")} · {new Date(r.requested_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi"})}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{statusLabel[r.status as RefundStatus]||r.status}</span></div>
        {r.external_reference&&<p className="text-xs text-muted-foreground">Confirmation: {r.external_reference}</p>}
        {(query.data?.events??[]).filter((event:any)=>event.refund_id===r.id).length>0&&<ol className="space-y-1 border-l pl-3 text-xs text-muted-foreground">{(query.data?.events??[]).filter((event:any)=>event.refund_id===r.id).map((event:any)=><li key={event.id}>{event.from_status?event.from_status+" → ":""}{event.to_status} · {new Date(event.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi"})}{event.note?" · "+event.note:""}</li>)}</ol>}
        {!["succeeded","failed","rejected"].includes(r.status)&&<div className="space-y-2 border-t pt-3">
          <Input value={refs[r.id]??r.external_reference??""} onChange={e=>setRefs(v=>({...v,[r.id]:e.target.value}))} maxLength={160} placeholder="External refund / bank / provider reference (required for success)"/>
          <Input value={notes[r.id]??""} onChange={e=>setNotes(v=>({...v,[r.id]:e.target.value}))} maxLength={1000} placeholder="Internal status note (optional)"/>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!creditNotes[r.id]} onChange={e=>setCreditNotes(v=>({...v,[r.id]:e.target.checked}))}/> Issue a credit note when the refund is confirmed</label>
          <div className="flex flex-wrap justify-end gap-2">
            {r.status==="requested"&&<><Button type="button" size="sm" variant="outline" disabled={busy===r.id} onClick={()=>void change(r.id,"rejected")}>Reject</Button><Button type="button" size="sm" variant="outline" disabled={busy===r.id} onClick={()=>void change(r.id,"approved")}>Approve</Button></>}
            {r.status==="approved"&&<Button type="button" size="sm" variant="outline" disabled={busy===r.id} onClick={()=>void change(r.id,"processing")}>Mark processing</Button>}
            {["approved","processing"].includes(r.status)&&<><Button type="button" size="sm" variant="outline" disabled={busy===r.id} onClick={()=>void change(r.id,"failed")}>Mark failed</Button><Button type="button" size="sm" disabled={busy===r.id||!(refs[r.id]||r.external_reference)} onClick={()=>void change(r.id,"succeeded")}>{busy===r.id?"Saving…":"Confirm refunded"}</Button></>}
          </div>
        </div>}
      </article>)}
    </div>
    <div className="space-y-3"><h3 className="font-semibold">Issued credit notes</h3>{(query.data?.creditNotes??[]).length===0?<p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">Credit notes will appear here after a refund is confirmed and a note is issued.</p>:(query.data?.creditNotes??[]).map((n:any)=><div key={n.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"><div className="flex items-center gap-3"><FileText className="h-4 w-4 text-muted-foreground"/><div><p className="text-sm font-semibold">{n.credit_note_number}</p><p className="text-xs text-muted-foreground">{new Date(n.issued_at).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi"})} · {n.status}</p></div></div><span className="font-semibold">{money(Number(n.amount))}</span></div>)}</div>
    <p className="text-xs text-muted-foreground">Refund processing is currently recorded and audited by Muchera staff. M-PESA B2C and PayPal refund API execution must be configured and tested separately before this screen can initiate automatic payouts.</p>
  </section>;
}
