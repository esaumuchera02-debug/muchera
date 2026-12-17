import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Clock3, FileText, Mail, Phone, Save, ShieldCheck, UserRound } from "lucide-react";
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
  const shown = rows.filter(r => (applied.status === "all" || (applied.status === "paid" ? r.status === "accepted" && r.due === 0 : r.status === "accepted" && r.due > 0))
    && (!applied.from || r.date.slice(0, 10) >= applied.from) && (!applied.to || r.date.slice(0, 10) <= applied.to));
  const outstandingCount = rows.filter(r => r.status === "accepted" && r.due > 0).length;
  return <section>
    <h1 className="font-display text-3xl sm:text-4xl">Invoices</h1>
    <p className="mt-2 text-sm text-muted-foreground">See what is due, track payments and open an invoice to pay securely with M-PESA.</p>
    <div className="mt-6 grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-[var(--admin-accent)]/30 bg-[var(--admin-accent-soft)] p-4 sm:p-5">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Clock3 className="h-4 w-4" />Outstanding balance</p>
        <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{money(totals.due)}</p>
        <p className="mt-1 text-xs text-muted-foreground">{outstandingCount} accepted {outstandingCount === 1 ? "invoice needs" : "invoices need"} payment</p>
      </div>
      <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><CheckCircle2 className="h-4 w-4" />Paid so far</p>
        <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{money(totals.paid)}</p>
        <p className="mt-1 text-xs text-muted-foreground">Across your project invoices</p>
      </div>
      <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><FileText className="h-4 w-4" />Invoices</p>
        <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{rows.length}</p>
        <p className="mt-1 text-xs text-muted-foreground">Total agreed value: {money(totals.total)}</p>
      </div>
    </div>
    <form onSubmit={e => { e.preventDefault(); setApplied({ status, from, to }); }} className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-card p-4">
      <div className="grid min-w-0 flex-1 gap-1.5 sm:flex-none"><Label htmlFor="inv-status">Payment status</Label><select id="inv-status" value={status} onChange={e => setStatus(e.target.value as typeof status)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-36"><option value="all">All invoices</option><option value="paid">Paid</option><option value="pending">Balance due</option></select></div>
      <div className="grid min-w-0 flex-1 gap-1.5 sm:flex-none"><Label htmlFor="inv-from">From</Label><Input id="inv-from" type="date" value={from} onChange={e => setFrom(e.target.value)} className="w-full sm:w-40" /></div>
      <div className="grid min-w-0 flex-1 gap-1.5 sm:flex-none"><Label htmlFor="inv-to">To</Label><Input id="inv-to" type="date" value={to} onChange={e => setTo(e.target.value)} className="w-full sm:w-40" /></div>
      <Button type="submit" variant="brand">Apply filters</Button>
    </form>
    <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-card">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 text-sm"><span className="flex items-center gap-2 font-medium"><FileText className="h-4 w-4" />Invoice history</span><span className="text-xs text-muted-foreground">{shown.length} {shown.length === 1 ? "invoice" : "invoices"}</span></div>
      {data.isLoading ? <p className="p-8 text-center text-sm text-muted-foreground">Loading invoices…</p> : data.isError ? <div className="p-8 text-center"><p className="text-sm text-muted-foreground">Invoices could not load. Please try again.</p><Button className="mt-3" variant="outline" size="sm" onClick={() => void data.refetch()}>Try again</Button></div> : shown.length === 0 ? <div className="px-4 py-12 text-center"><FileText className="mx-auto h-9 w-9 text-muted-foreground" /><p className="mt-3 text-sm font-medium">No invoices found</p><p className="mt-1 text-xs text-muted-foreground">{rows.length === 0 ? "Invoices appear here once the studio sends you a quote." : "Try changing your filters to see more invoices."}</p></div> :
        <ul className="divide-y divide-line">{shown.map(r => {
          const accepted = r.status === "accepted";
          const paidInFull = accepted && r.due === 0;
          const statusLabel = !accepted ? "Awaiting acceptance" : paidInFull ? "Paid in full" : r.paid > 0 ? "Part-paid" : "Payment due";
          return <li key={r.id}>
            <Link to="/projects/$project" params={{ project: r.project_id }} className="block p-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--admin-accent)] sm:px-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{projectTitles[r.project_id] ?? "Project"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">MUCH-INV-{r.id.slice(0, 8).toUpperCase()} · {day(r.date)}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${paidInFull ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : accepted ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>{statusLabel}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div><p className="text-[11px] text-muted-foreground">Invoice total</p><p className="mt-0.5 text-sm font-semibold tabular-nums">{money(r.total)}</p></div>
                <div><p className="text-[11px] text-muted-foreground">Paid</p><p className="mt-0.5 text-sm font-medium tabular-nums">{money(r.paid)}</p></div>
                <div className="col-span-2 rounded-xl bg-muted/50 px-3 py-2 sm:col-span-1"><p className="text-[11px] text-muted-foreground">{accepted ? "Remaining balance" : "Next step"}</p><p className="mt-0.5 text-sm font-semibold tabular-nums">{accepted ? money(r.due) : "Review quote"}</p></div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-1.5 text-sm font-semibold text-[var(--admin-accent)]">{accepted && !paidInFull ? "View invoice & pay" : accepted ? "View payment history" : "Review quote"}<ArrowRight className="h-4 w-4" /></div>
            </Link>
          </li>;
        })}</ul>}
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
