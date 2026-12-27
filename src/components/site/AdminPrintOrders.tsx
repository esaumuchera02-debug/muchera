import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AlertCircle, CheckCircle2, FileText, RefreshCw, Search, Truck, Store, PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { createPrintArtworkDownload, updatePrintOrderStatus } from "@/lib/print-checkout.functions";
import { reconcilePaymentAsAdmin } from "@/lib/payment-reconciliation.functions";
import { AdminOfflinePaymentDialog } from "@/components/site/AdminOfflinePaymentDialog";
import { toast } from "sonner";

const money=(value:number)=>`KES ${value.toLocaleString("en-KE")}`;
const statusLabel:Record<string,string>={awaiting_payment:"Awaiting payment",payment_pending:"Payment prompt sent",paid:"Paid",processing:"Processing",ready:"Ready for collection",completed:"Completed",cancelled:"Cancelled",payment_failed:"Payment failed"};
type WorkflowStatus = "processing" | "ready" | "completed" | "cancelled";
function nextStatuses(status:string):WorkflowStatus[]{
  if(status==="paid")return ["processing"];
  if(status==="processing")return ["ready"];
  if(status==="ready")return ["completed"];
  if(status==="awaiting_payment"||status==="payment_failed")return ["cancelled"];
  return [];
}
export function AdminPrintOrders(){
  const qc=useQueryClient();
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState<"all"|"action"|"production"|"completed"|"cancelled">("all");
  async function reconcilePrintPayment(paymentId:string){
    try{
      const result=await reconcilePaymentAsAdmin({data:{ledger:"print",paymentId}});
      if(result.status==="paid")toast.success("Safaricom confirmed payment. The order ledger has been settled.");
      else if(result.status==="failed")toast.warning("Safaricom confirmed this payment attempt failed.");
      else toast.info("Payment is still pending with Safaricom. Do not ask the customer to pay again.");
      await Promise.all([qc.invalidateQueries({queryKey:["admin","print-orders"]}),qc.invalidateQueries({queryKey:["admin","print-order-payments"]})]);
    }catch(error){toast.error(error instanceof Error?error.message:"Payment could not be reconciled.");}
  }
  async function changeStatus(orderId:string,status:WorkflowStatus){
    if(status==="cancelled"&&!window.confirm("Cancel this print order? A status email will be sent to the customer."))return;
    try{
      const result=await updatePrintOrderStatus({data:{orderId,status}});
      if(result.emailStatus==="failed")toast.error("Order updated, but the customer email failed. Use Resend status email to retry.");
      else if(result.emailStatus==="suppressed")toast.warning("Order updated. The customer's email address is suppressed.");
      else toast.success("Order status updated and customer notified.");
      await qc.invalidateQueries({queryKey:["admin","print-orders"]});
    }catch(error){toast.error(error instanceof Error?error.message:"Order status could not be updated.");}
  }
  const orders=useQuery({queryKey:["admin","print-orders"],queryFn:async()=>{
    const {data,error}=await (supabase as any).from("print_orders").select("*").order("created_at",{ascending:false}).limit(100);
    if(error)throw error;
    return data as any[];
  },refetchInterval:20000});
  const paymentRows=useQuery({queryKey:["admin","print-order-payments",orders.data?.map(order=>order.id).join(",")],enabled:!!orders.data?.length,queryFn:async()=>{
    const ids=orders.data?.map(order=>order.id)??[];
    if(!ids.length)return [];
    const {data,error}=await (supabase as any).from("print_order_payments")
      .select("id,order_id,status,amount,phone,checkout_request_id,merchant_request_id,mpesa_receipt,result_code,result_description,payment_method,created_at,updated_at")
      .in("order_id",ids).order("created_at",{ascending:false});
    if(error)throw error;
    return data as any[];
  },refetchInterval:20000});
  const offlineAudit=useQuery({queryKey:["admin-offline-payment-audit","print",paymentRows.data?.map(row=>row.id).join(",")],enabled:!!paymentRows.data?.length,queryFn:async()=>{
    const ids=paymentRows.data?.map(row=>row.id)??[];
    if(!ids.length)return [];
    const {data,error}=await (supabase as any).from("offline_payment_audit").select("payment_id,reference,notes,recorded_by,recorded_at,payment_method").eq("ledger","print").in("payment_id",ids);
    if(error)throw error;
    return data as any[];
  }});
  const allOrders=orders.data??[];
  const counts={all:allOrders.length,action:allOrders.filter(order=>["awaiting_payment","payment_pending","paid","payment_failed"].includes(order.status)||order.status_email_status==="failed").length,production:allOrders.filter(order=>["processing","ready"].includes(order.status)).length,completed:allOrders.filter(order=>order.status==="completed").length,cancelled:allOrders.filter(order=>order.status==="cancelled").length};
  const visibleOrders=allOrders.filter(order=>{
    const term=search.trim().toLowerCase();
    const matchesSearch=!term||[order.order_number,order.customer_name,order.customer_email,order.customer_phone,...(order.items??[]).map((item:any)=>item.name)].some(value=>String(value??"").toLowerCase().includes(term));
    const matchesFilter=filter==="all"||(filter==="action"?["awaiting_payment","payment_pending","paid","payment_failed"].includes(order.status)||order.status_email_status==="failed":filter==="production"?["processing","ready"].includes(order.status):order.status===filter);
    return matchesSearch&&matchesFilter;
  });
  return <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">ORDER OPERATIONS</p><h2 className="mt-1 font-display text-2xl">Print orders</h2><p className="mt-1 text-sm text-muted-foreground">Review new orders, resolve payment checks, and move paid work through production and handover.</p></div><Button variant="outline" size="pill" onClick={()=>void orders.refetch()} disabled={orders.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${orders.isFetching?"animate-spin":""}`}/>Refresh</Button></div>
    <div className="grid grid-cols-2 gap-2 xl:grid-cols-4"><div className="rounded-2xl border bg-card p-3 sm:p-4"><p className="text-xs text-muted-foreground">All orders</p><p className="mt-1 text-2xl font-semibold tabular-nums">{counts.all}</p></div><div className="rounded-2xl border bg-card p-3 sm:p-4"><p className="flex items-center gap-1 text-xs text-muted-foreground"><AlertCircle className="h-3.5 w-3.5"/>Needs attention</p><p className="mt-1 text-2xl font-semibold tabular-nums">{counts.action}</p></div><div className="rounded-2xl border bg-card p-3 sm:p-4"><p className="text-xs text-muted-foreground">In production</p><p className="mt-1 text-2xl font-semibold tabular-nums">{counts.production}</p></div><div className="rounded-2xl border bg-card p-3 sm:p-4"><p className="flex items-center gap-1 text-xs text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5"/>Completed</p><p className="mt-1 text-2xl font-semibold tabular-nums">{counts.completed}</p></div></div>
    <div className="rounded-2xl border bg-card p-3 sm:p-4"><label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search order number, customer or item…" className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring" aria-label="Search print orders"/></label><div className="mt-3 flex gap-2 overflow-x-auto pb-1">{(["all","action","production","completed","cancelled"] as const).map(value=><button key={value} type="button" aria-pressed={filter===value} onClick={()=>setFilter(value)} className={`shrink-0 rounded-full border px-3 py-2 text-xs font-semibold transition ${filter===value?"border-foreground bg-foreground text-background":"border-line bg-background text-muted-foreground hover:text-foreground"}`}>{({all:"All",action:"Needs attention",production:"Active progress",completed:"Completed",cancelled:"Cancelled"})[value]} <span className="ml-1 tabular-nums opacity-70">{counts[value]}</span></button>)}</div></div>
    {orders.isLoading?<div className="rounded-2xl border p-8 text-sm text-muted-foreground">Loading online orders…</div>:orders.isError?<div role="alert" className="rounded-2xl border border-destructive/30 p-6 text-sm text-destructive">Online orders could not be loaded. Confirm that the online print orders database migration has been applied.</div>:!orders.data?.length?<div className="rounded-2xl border border-dashed p-10 text-center"><FileText className="mx-auto h-8 w-8 text-muted-foreground"/><h3 className="mt-3 font-semibold">No online orders yet</h3><p className="mt-1 text-sm text-muted-foreground">New website orders will appear here.</p></div>:<div className="grid gap-3">{visibleOrders.map(order=>{
      const next=nextStatuses(order.status) as WorkflowStatus[];
      const payment=paymentRows.data?.find(row=>row.order_id===order.id);
      const pendingAge=payment?.status==="pending"?Date.now()-new Date(payment.created_at).getTime():0;
      const delayedPayment=payment?.status==="pending"&&Number.isFinite(pendingAge)&&pendingAge>=2*60_000;
      return <article key={order.id} className="rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold text-muted-foreground">{order.order_number} · {new Date(order.created_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short"})}</p><h3 className="mt-1 font-semibold">{order.customer_name}</h3><p className="mt-1 text-xs text-muted-foreground">{order.customer_email} · {order.customer_phone}</p></div><div className="text-right"><p className="text-lg font-bold">{money(Number(order.total_amount))}</p>{Number(order.discount_amount)>0&&<p className="mt-1 text-[11px] font-medium text-emerald-700">5% welcome discount · −{money(Number(order.discount_amount))}</p>}<span className="mt-1 inline-flex rounded-full bg-muted px-3 py-1 text-[11px] font-semibold">{statusLabel[order.status]??order.status}</span></div></div>
        <details className="mt-3 rounded-xl border border-line bg-muted/10 p-3"><summary className="cursor-pointer text-xs font-semibold">Order details · {(order.items??[]).length} items · {order.fulfilment_method==="delivery"?"Rider delivery":order.fulfilment_method==="matatu"?"Matatu parcel":"Studio collection"}</summary>
        <div className="mt-4 grid gap-3 border-t pt-4 text-xs sm:grid-cols-3"><div><span className="text-muted-foreground">Fulfilment</span><p className="mt-1 inline-flex items-center gap-1 font-medium">{order.fulfilment_method==="delivery"?<Truck className="h-3.5 w-3.5"/>:order.fulfilment_method==="matatu"?<PackageCheck className="h-3.5 w-3.5"/>:<Store className="h-3.5 w-3.5"/>}{order.fulfilment_method==="delivery"?"Rider delivery":order.fulfilment_method==="matatu"?"Matatu parcel":"Studio collection"}</p>{order.fulfilment_method==="delivery"&&order.delivery_zone&&<p className="mt-1 text-muted-foreground">{order.delivery_zone} · {order.delivery_address}{order.delivery_distance_km ? ` · ${Number(order.delivery_distance_km).toFixed(1)} km` : ""}</p>}{order.fulfilment_method==="matatu"&&<div className="mt-1 space-y-1 text-muted-foreground"><p>{order.matatu_destination} · {order.matatu_route}</p><p>Recipient: {order.matatu_recipient} · {order.matatu_recipient_phone}</p><p>Parcel fare collected separately by operator.</p></div>}</div><div><span className="text-muted-foreground">Turnaround</span><p className="mt-1 font-medium">{order.turnaround} · {order.preferred_date||"Date flexible"}</p></div><div><span className="text-muted-foreground">Payment</span><p className="mt-1 font-medium">{order.payment_phone||"—"}</p>
          <p className="mt-1 font-medium">{payment?.status==="paid"?"Verified · paid":payment?.status==="pending"?(delayedPayment?"Delayed · still pending":"Pending · reconciling"):payment?.status==="failed"?"Safaricom attempt failed":"No STK attempt recorded"}</p>
          {payment?.status==="pending"&&<p className="mt-1 text-[11px] leading-4 text-amber-700 dark:text-amber-400">Do not ask the customer to pay again while this attempt is unresolved.</p>}
          {payment?.status==="pending"&&delayedPayment&&<Button type="button" size="sm" variant="outline" className="mt-2" onClick={()=>void reconcilePrintPayment(payment.id)}><RefreshCw className="mr-2 h-3.5 w-3.5"/>Check with Safaricom</Button>}
          {payment?.result_description&&<p className="mt-1 break-words text-[11px] leading-4 text-muted-foreground">Safaricom check: {payment.result_description}</p>}
          {payment?.mpesa_receipt&&<p className="mt-1 text-[11px] text-muted-foreground">Receipt: {payment.mpesa_receipt}</p>}
          {payment?.checkout_request_id&&<p className="mt-1 text-[10px] text-muted-foreground">Checkout ref: …{String(payment.checkout_request_id).slice(-8)}</p>}
          {paymentRows.isError&&<p className="mt-1 text-[11px] text-destructive">Payment diagnostics unavailable.</p>}
          {["awaiting_payment","payment_pending","payment_failed"].includes(order.status)&&paymentRows.isSuccess&&!paymentRows.data?.some(row=>row.order_id===order.id&&row.status==="pending")&&payment?.status!=="paid"&&<div className="mt-3"><AdminOfflinePaymentDialog ledger="print" orderId={order.id} amount={Number(order.total_amount)} label={"Print order "+order.order_number}/></div>}
          {payment?.payment_method&&payment.payment_method!=="mpesa"&&<p className="mt-1 text-[11px] text-muted-foreground">Recorded via {payment.payment_method.replaceAll("_"," ")}</p>}
          {payment?.id&&offlineAudit.data?.find(row=>row.payment_id===payment.id)&&<div className="mt-2 rounded-lg bg-muted/50 p-2 text-[11px] text-muted-foreground"><p>Reference: {offlineAudit.data.find(row=>row.payment_id===payment.id)?.reference||"Not supplied"}</p>{offlineAudit.data.find(row=>row.payment_id===payment.id)?.notes&&<p className="mt-1">Note: {offlineAudit.data.find(row=>row.payment_id===payment.id)?.notes}</p>}<p className="mt-1">Recorded {new Date(offlineAudit.data.find(row=>row.payment_id===payment.id)!.recorded_at).toLocaleString("en-KE")}</p></div>}
        </div></div>
        <div className="mt-4 border-t pt-4"><p className="text-xs font-semibold">Items</p><ul className="mt-2 space-y-1">{(order.items??[]).map((item:any,index:number)=><li key={index} className="text-xs text-muted-foreground">{item.quantity} {item.unit} · {item.name}</li>)}</ul>
        {(order.artwork_files??[]).length>0&&<div className="mt-3 rounded-lg bg-muted/50 p-3"><p className="text-xs font-semibold">Artwork attached</p>{order.artwork_files.map((file:any,index:number)=><button type="button" key={index} onClick={async()=>{try{const result=await createPrintArtworkDownload({data:{orderId:order.id,path:file.path}});window.open(result.url,"_blank","noopener,noreferrer");}catch(error){window.alert(error instanceof Error?error.message:"Could not open this artwork file.");}}} className="mt-1 block max-w-full truncate text-left text-xs font-medium text-primary underline underline-offset-4">{file.name} · Download</button>)}</div>}
        </div>
        </details>
        {(next.length>0||order.status_email_status==="failed")&&<div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">{next.length>0&&<Button type="button" size="sm" variant="brand" onClick={()=>void changeStatus(order.id,next[0]!)}>{next[0]==="processing"?"Mark processing":next[0]==="ready"?"Mark ready":next[0]==="completed"?"Mark completed":"Cancel order"}</Button>}{order.status_email_status==="failed"&&<Button type="button" size="sm" variant="outline" onClick={()=>void changeStatus(order.id,order.status as WorkflowStatus)}>Resend status email</Button>}</div>}
        {order.status_email_status==="failed"&&<p className="mt-2 text-xs text-destructive">Customer status email failed. You can retry it above.</p>}
        {order.status_email_status==="sent"&&<p className="mt-2 text-xs text-muted-foreground">Customer notified by email.</p>}
      </article>;
    })}{visibleOrders.length===0&&<div className="rounded-2xl border border-dashed p-8 text-center"><FileText className="mx-auto h-7 w-7 text-muted-foreground"/><p className="mt-3 font-semibold">{allOrders.length?"No matching orders":"No online orders yet"}</p><p className="mt-1 text-sm text-muted-foreground">{allOrders.length?"Try another filter or search term.":"New website orders will appear here."}</p></div>}</div>}
  </section>;
}
