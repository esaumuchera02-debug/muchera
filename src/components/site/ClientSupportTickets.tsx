import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LifeBuoy, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitSupportTicket } from "@/lib/support.functions";
import { isRegisteredClientAccount } from "@/lib/registered-account";

const db = supabase as unknown as { from: (table: string) => any };
type Ticket = { id:string;subject:string;category:string;reference:string;message:string;status:string;admin_reply:string|null;created_at:string;responded_at:string|null };
const statusLabel:Record<string,string>={open:"Open",in_progress:"In progress",resolved:"Resolved"};
export function ClientSupportTickets(){
  const qc=useQueryClient();
  const [userId,setUserId]=useState("");
  const [registered,setRegistered]=useState(false);
  const [subject,setSubject]=useState("");
  const [category,setCategory]=useState<"order"|"payment"|"artwork"|"delivery"|"account"|"other">("other");
  const [reference,setReference]=useState("");
  const [message,setMessage]=useState("");
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  useEffect(()=>{let active=true;void supabase.auth.getUser().then(({data})=>{if(active){const user=data.user;setUserId(user?.id??"");setRegistered(isRegisteredClientAccount(user));}});return()=>{active=false;};},[]);
  const tickets=useQuery({queryKey:["client-support-tickets",userId],enabled:!!userId,queryFn:async()=>{const {data,error}=await db.from("client_support_tickets").select("id,subject,category,reference,message,status,admin_reply,created_at,responded_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(30);if(error)throw error;return (data??[]) as Ticket[];},refetchInterval:30000});
  async function submit(event:React.FormEvent){
    event.preventDefault();setError("");setSuccess("");
    if(!userId||!registered){setError("Please sign in with a registered account and verify your email before sending a support request.");return;}
    if(subject.trim().length<4||message.trim().length<10){setError("Add a subject and explain the issue in at least 10 characters.");return;}
    setSaving(true);
    try {
      await submitSupportTicket({ data: { subject: subject.trim(), category, reference: reference.trim(), message: message.trim() } });
    } catch {
      setSaving(false);
      setError("Your request could not be sent. Sign in with a verified account and try again.");
      return;
    }
    setSaving(false);
    setSubject("");setCategory("other");setReference("");setMessage("");
    setSuccess("Your support request has been sent. You can follow replies in this section.");
    await qc.invalidateQueries({queryKey:["client-support-tickets",userId]});
  }
  return <section className="mt-6 grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
    <div className="rounded-3xl border border-line bg-card p-5 sm:p-7"><div className="flex items-center gap-2"><LifeBuoy className="h-5 w-5 text-muted-foreground"/><h2 className="font-display text-2xl">Send a support request</h2></div><p className="mt-2 text-sm text-muted-foreground">Tell us what you need help with. You can follow the reply here without leaving your account.</p>
      <form onSubmit={submit} className="mt-5 grid gap-4"><div className="grid gap-1.5"><Label htmlFor="support-subject">Subject</Label><Input id="support-subject" value={subject} onChange={e=>setSubject(e.target.value)} maxLength={140} required placeholder="What do you need help with?"/></div><div className="grid gap-1.5"><Label htmlFor="support-category">Category</Label><select id="support-category" value={category} onChange={e=>setCategory(e.target.value as typeof category)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">{[["order","Order"],["payment","Payment"],["artwork","Artwork"],["delivery","Delivery or collection"],["account","Account"],["other","Other"]].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div><div className="grid gap-1.5"><Label htmlFor="support-reference">Order / project reference (optional)</Label><Input id="support-reference" value={reference} onChange={e=>setReference(e.target.value)} maxLength={100} placeholder="e.g. MOR-…"/></div><div className="grid gap-1.5"><Label htmlFor="support-message">How can we help?</Label><Textarea id="support-message" value={message} onChange={e=>setMessage(e.target.value)} maxLength={4000} minLength={10} rows={5} required placeholder="Describe the issue and what outcome you need…"/></div><Button type="submit" disabled={saving}><Send className="mr-2 h-4 w-4"/>{saving?"Sending…":"Send request"}</Button>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{success&&<p role="status" className="rounded-lg border border-line bg-muted/40 p-3 text-sm">{success}</p>}</form>
    </div>
    <div className="rounded-3xl border border-line bg-card p-5 sm:p-7"><h2 className="font-display text-2xl">Your support requests</h2><p className="mt-2 text-sm text-muted-foreground">Replies and status changes appear here.</p>{tickets.isLoading?<p className="mt-5 text-sm text-muted-foreground">Loading requests…</p>:tickets.isError?<p role="alert" className="mt-5 text-sm text-destructive">Support requests could not be loaded.</p>:!tickets.data?.length?<p className="mt-5 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">You haven't sent a support request yet.</p>:<div className="mt-5 space-y-3">{tickets.data.map(ticket=><article key={ticket.id} className="rounded-2xl border border-line bg-background p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{ticket.subject}</h3><span className="rounded-full bg-muted px-3 py-1 text-[11px] font-medium">{statusLabel[ticket.status]??ticket.status}</span></div><p className="mt-1 text-xs capitalize text-muted-foreground">{ticket.category} {ticket.reference ? "· "+ticket.reference : ""} · {new Date(ticket.created_at).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium"})}</p><p className="mt-3 whitespace-pre-wrap text-sm">{ticket.message}</p>{ticket.admin_reply&&<div className="mt-3 rounded-xl bg-[var(--admin-accent-soft)] p-3"><p className="text-[11px] font-semibold uppercase tracking-wider">Studio reply</p><p className="mt-2 whitespace-pre-wrap text-sm">{ticket.admin_reply}</p>{ticket.responded_at&&<p className="mt-2 text-[11px] text-muted-foreground">{new Date(ticket.responded_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium",timeStyle:"short"})}</p>}</div>}</article>)}</div>}</div>
  </section>;
}
