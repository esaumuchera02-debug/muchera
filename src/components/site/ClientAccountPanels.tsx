import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock3, FileText, Mail, Phone, Save, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Quote = { id: string; project_id: string; total_amount: number; status: string; created_at: string; sent_at: string | null };
type Payment = { quote_id: string; amount: number; status: string };
const db = supabase as unknown as { from: (t: string) => any };
const money = (n: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(n);
const day = (v: string) => new Date(v).toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric", timeZone: "Africa/Nairobi" });

export function InvoicesPanel({ projectTitles }: { projectTitles: Record<string, string> }) {
  const [status, setStatus] = useState<"all" | "paid" | "pending">("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState({ status: "all", from: "", to: "" });
  const data = useQuery({
    queryKey: ["client-invoices"],
    queryFn: async () => {
      const [q, p] = await Promise.all([
        db.from("project_quotes").select("id,project_id,total_amount,status,created_at,sent_at").in("status", ["sent", "accepted"]).order("created_at", { ascending: false }),
        db.from("project_payments").select("quote_id,amount,status").eq("status", "paid"),
      ]);
      if (q.error) throw q.error;
      if (p.error) throw p.error;
      return { quotes: (q.data ?? []) as Quote[], payments: (p.data ?? []) as Payment[] };
    },
    refetchInterval: 10000,
  });
  const rows = useMemo(() => (data.data?.quotes ?? []).map(quote => {
    const paid = (data.data?.payments ?? []).filter(x => x.quote_id === quote.id).reduce((s, x) => s + Number(x.amount), 0);
    const total = Number(quote.total_amount);
    return { ...quote, total, paid, due: Math.max(0, total - paid), date: quote.sent_at ?? quote.created_at };
  }), [data.data]);
  const totals = rows.reduce((a, r) => ({ total: a.total + r.total, paid: a.paid + r.paid, due: a.due + r.due }), { total: 0, paid: 0, due: 0 });
  const shown = rows.filter(r => (applied.status === "all" || (applied.status === "paid" ? r.due === 0 : r.due > 0))
    && (!applied.from || r.date.slice(0, 10) >= applied.from) && (!applied.to || r.date.slice(0, 10) <= applied.to));
  return <section>
    <h1 className="font-display text-3xl sm:text-4xl">Invoices</h1>
    <p className="mt-2 text-sm text-muted-foreground">Every invoice for your projects, with what is paid and what is due.</p>
    <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[{ l: "Total invoices", v: String(rows.length) }, { l: "Total amount", v: money(totals.total) }, { l: "Paid", v: money(totals.paid), i: CheckCircle2 }, { l: "Pending", v: money(totals.due), i: Clock3 }].map(c => <div key={c.l} className="rounded-2xl border border-line bg-card p-4"><p className="flex items-center gap-1.5 text-xs text-muted-foreground">{c.i && <c.i className="h-3.5 w-3.5" />}{c.l}</p><p className="mt-1 font-display text-xl">{c.v}</p></div>)}
    </div>
    <form onSubmit={e => { e.preventDefault(); setApplied({ status, from, to }); }} className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-card p-4">
      <div className="grid gap-1.5"><Label htmlFor="inv-status">Payment status</Label><select id="inv-status" value={status} onChange={e => setStatus(e.target.value as typeof status)} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="all">All</option><option value="paid">Paid</option><option value="pending">Pending</option></select></div>
      <div className="grid gap-1.5"><Label htmlFor="inv-from">From</Label><Input id="inv-from" type="date" value={from} onChange={e => setFrom(e.target.value)} className="w-40" /></div>
      <div className="grid gap-1.5"><Label htmlFor="inv-to">To</Label><Input id="inv-to" type="date" value={to} onChange={e => setTo(e.target.value)} className="w-40" /></div>
      <Button type="submit" variant="brand">Filter</Button>
    </form>
    <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-card">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 text-sm"><span className="flex items-center gap-2 font-medium"><FileText className="h-4 w-4" />Invoice history</span><span className="text-xs text-muted-foreground">{shown.length} {shown.length === 1 ? "invoice" : "invoices"}</span></div>
      {data.isLoading ? <p className="p-8 text-center text-sm text-muted-foreground">Loading invoices…</p> : data.isError ? <p className="p-8 text-center text-sm text-muted-foreground">Invoices could not load. Please try again.</p> : shown.length === 0 ? <div className="px-4 py-12 text-center"><FileText className="mx-auto h-9 w-9 text-muted-foreground" /><p className="mt-3 text-sm font-medium">No invoices found</p><p className="mt-1 text-xs text-muted-foreground">Invoices appear here once the studio sends you a quote.</p></div> :
        <ul className="divide-y divide-line">{shown.map(r => <li key={r.id}><Link to="/projects/$project" params={{ project: r.project_id }} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-3 hover:bg-muted/50"><span className="min-w-0"><span className="block truncate text-sm font-medium">{projectTitles[r.project_id] ?? "Project"}</span><span className="block text-xs text-muted-foreground">MUCH-INV-{r.id.slice(0, 8).toUpperCase()} · {day(r.date)}</span></span><span className="text-right"><span className="block text-sm font-semibold">{money(r.total)}</span><span className="block text-xs text-muted-foreground">{r.due === 0 ? "Paid" : `${money(r.due)} due`}</span></span></Link></li>)}</ul>}
    </div>
  </section>;
}

export function ProfilePanel() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryZone, setDeliveryZone] = useState("");
  const [since, setSince] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { void supabase.auth.getUser().then(({ data }) => { const u = data.user; if (!u) return; setEmail(u.email ?? ""); setName(String(u.user_metadata?.["full_name"] ?? u.user_metadata?.["name"] ?? "")); setPhone(String(u.user_metadata?.["phone"] ?? "")); setDeliveryAddress(String(u.user_metadata?.["delivery_address"] ?? "")); setDeliveryZone(String(u.user_metadata?.["delivery_zone"] ?? "")); setSince(u.created_at); }); }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim().slice(0, 100);
    const cleanPhone = phone.trim().slice(0, 20);
    if (!cleanName) { toast.error("Please enter your full name."); return; }
    if (cleanPhone && !/^\+?[0-9 ]{9,20}$/.test(cleanPhone)) { toast.error("Please enter a valid phone number."); return; }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ data: { full_name: cleanName, phone: cleanPhone, delivery_address: deliveryAddress.trim().slice(0,500), delivery_zone: deliveryZone.trim().slice(0,160) } });
    setSaving(false);
    if (error) toast.error("Your changes could not be saved."); else toast.success("Profile saved.");
  }
  return <section className="max-w-2xl rounded-2xl border border-line bg-card p-5 sm:p-7">
    <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-muted"><UserRound className="h-5 w-5" /></span><div><h1 className="font-display text-2xl">My profile</h1><p className="text-xs text-muted-foreground">Manage your account details</p></div></div>
    <form onSubmit={save} className="mt-6 grid gap-5">
      <div className="grid gap-1.5"><Label htmlFor="pf-email">Email</Label><div className="relative"><Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="pf-email" value={email} disabled className="pl-9" /></div><p className="text-xs text-muted-foreground">Email cannot be changed</p></div>
      <div className="grid gap-1.5"><Label htmlFor="pf-name">Full name</Label><div className="relative"><UserRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="pf-name" value={name} maxLength={100} onChange={e => setName(e.target.value)} className="pl-9" /></div></div>
      <div className="grid gap-1.5"><Label htmlFor="pf-phone">Phone number</Label><div className="relative"><Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="pf-phone" type="tel" value={phone} maxLength={20} placeholder="+254…" onChange={e => setPhone(e.target.value)} className="pl-9" /></div><p className="text-xs text-muted-foreground">So the studio can reach you about your projects</p></div>
      <div className="grid gap-1.5"><Label htmlFor="pf-delivery-address">Saved delivery address</Label><Input id="pf-delivery-address" value={deliveryAddress} maxLength={500} placeholder="Building, street, estate or landmark" onChange={e => setDeliveryAddress(e.target.value)} /><p className="text-xs text-muted-foreground">Used to prefill online print checkout. You can change it for each order.</p></div>
      <div className="grid gap-1.5"><Label htmlFor="pf-delivery-zone">Area / neighbourhood</Label><Input id="pf-delivery-zone" value={deliveryZone} maxLength={160} placeholder="e.g. Parklands, Westlands" onChange={e => setDeliveryZone(e.target.value)} /></div>
      <Button type="submit" variant="brand" disabled={saving}><Save className="h-4 w-4" />{saving ? "Saving…" : "Save changes"}</Button>
    </form>
    {since && <p className="mt-6 flex items-center gap-2 border-t border-line pt-5 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4" />Member since {day(since)}</p>}
  </section>;
}
