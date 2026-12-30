import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Clock3, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { reconcilePaymentAsAdmin } from "@/lib/payment-reconciliation.functions";
import { getAdminPayPalWebhookEvents, reconcilePayPalSessionAsAdmin } from "@/lib/paypal-reconciliation.functions";

const db = supabase as any;
const money = (value: number) => "KES " + Number(value || 0).toLocaleString("en-KE");
type ReconciliationRow = {
  id: string;
  ledger: "print" | "project" | "sale" | "offer" | "paypal";
  provider: "M-PESA" | "PayPal";
  reference: string;
  amount: number;
  status: string;
  created_at: string;
  updated_at?: string | null;
  flow_type?: string;
};

export function AdminPaymentReconciliation() {
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const reconcileMpesa = useServerFn(reconcilePaymentAsAdmin);
  const reconcilePaypal = useServerFn(reconcilePayPalSessionAsAdmin);
  const loadWebhookEvents = useServerFn(getAdminPayPalWebhookEvents);
  const webhookEvents = useQuery({ queryKey: ["admin-paypal-webhook-history"], queryFn: () => loadWebhookEvents({ data: {} }), refetchInterval: 30000 });
  const payments = useQuery({
    queryKey: ["admin-payment-reconciliation"],
    queryFn: async (): Promise<ReconciliationRow[]> => {
      const [print, project, sale, offer, paypal] = await Promise.all([
        db.from("print_order_payments").select("id,amount,status,created_at,updated_at,order_id,payment_method").in("status", ["pending"]).order("created_at", { ascending: true }).limit(100),
        db.from("project_payments").select("id,amount,status,created_at,updated_at,project_id,payment_method,receipt_email_status").in("status", ["pending", "paid"]).order("created_at", { ascending: true }).limit(100),
        db.from("custom_offer_sale_payments").select("id,amount,status,created_at,updated_at,sale_id").in("status", ["pending"]).order("created_at", { ascending: true }).limit(100),
        db.from("custom_offer_payments").select("id,amount,status,created_at,updated_at,offer_id").in("status", ["pending"]).order("created_at", { ascending: true }).limit(100),
        db.from("paypal_payment_sessions").select("id,amount_kes,status,created_at,updated_at,flow_type,print_order_id,custom_offer_id,project_quote_id,paypal_order_id").in("status", ["created", "approved"]).order("created_at", { ascending: true }).limit(100),
      ]);
      for (const result of [print, project, sale, offer, paypal]) if (result.error) throw result.error;
      const rows: ReconciliationRow[] = [
        ...(print.data ?? []).filter((row: any) => row.payment_method === "mpesa").map((row: any) => ({ id: row.id, ledger: "print" as const, provider: "M-PESA" as const, reference: row.order_id, amount: Number(row.amount), status: row.status, created_at: row.created_at, updated_at: row.updated_at })),
        ...(project.data ?? []).filter((row: any) => row.payment_method !== "paypal" && (row.status === "pending" || (row.status === "paid" && (!row.receipt_email_status || row.receipt_email_status === "pending" || row.receipt_email_status === "failed" || (row.receipt_email_status === "sending" && row.updated_at && new Date(row.updated_at).getTime() < Date.now() - 10 * 60 * 1000))))).map((row: any) => ({ id: row.id, ledger: "project" as const, provider: "M-PESA" as const, reference: row.project_id, amount: Number(row.amount), status: row.status === "paid" ? "paid · receipt retry" : row.status, created_at: row.created_at, updated_at: row.updated_at })),
        ...(sale.data ?? []) .map((row: any) => ({ id: row.id, ledger: "sale" as const, provider: "M-PESA" as const, reference: row.sale_id, amount: Number(row.amount), status: row.status, created_at: row.created_at, updated_at: row.updated_at })),
        ...(offer.data ?? []).map((row: any) => ({ id: row.id, ledger: "offer" as const, provider: "M-PESA" as const, reference: row.offer_id, amount: Number(row.amount), status: row.status, created_at: row.created_at, updated_at: row.updated_at })),
        ...(paypal.data ?? []).map((row: any) => ({ id: row.id, ledger: "paypal" as const, provider: "PayPal" as const, reference: row.paypal_order_id || row.id, amount: Number(row.amount_kes), status: row.status, created_at: row.created_at, updated_at: row.updated_at, flow_type: row.flow_type })),
      ];
      return rows.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    },
    refetchInterval: 20000,
  });

  async function check(row: ReconciliationRow) {
    setBusyId(row.id);
    try {
      const result = row.ledger === "paypal"
        ? await reconcilePaypal({ data: { sessionId: row.id } })
        : await reconcileMpesa({ data: { ledger: row.ledger, paymentId: row.id } });
      toast.message(row.provider + " status: " + result.status + (("providerStatus" in result && result.providerStatus) ? " (provider: " + result.providerStatus + ")" : ""));
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-payment-reconciliation"] }),
        qc.invalidateQueries({ queryKey: ["admin-paypal-webhook-history"] }),
        qc.invalidateQueries({ queryKey: ["print-orders"] }),
        qc.invalidateQueries({ queryKey: ["project-payments"] }),
        qc.invalidateQueries({ queryKey: ["admin", "custom-offer-sales"] }),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Payment status could not be checked. The payment remains unresolved.");
    } finally {
      setBusyId(null);
    }
  }

  const rows = payments.data ?? [];
  return <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">PAYMENT OPERATIONS</p><h2 className="mt-1 font-display text-2xl">Payment reconciliation</h2><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Recheck unresolved M-PESA and PayPal attempts against their providers. A payment is never marked paid from an admin click alone.</p></div>
      <Button variant="outline" size="pill" onClick={() => void payments.refetch()} disabled={payments.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${payments.isFetching ? "animate-spin" : ""}`}/>Refresh queue</Button>
    </div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">Unresolved attempts</p><p className="mt-1 text-2xl font-semibold tabular-nums">{rows.length}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">M-PESA</p><p className="mt-1 text-2xl font-semibold tabular-nums">{rows.filter(row => row.provider === "M-PESA").length}</p></div>
      <div className="col-span-2 rounded-2xl border bg-card p-4 sm:col-span-1"><p className="text-xs text-muted-foreground">PayPal</p><p className="mt-1 text-2xl font-semibold tabular-nums">{rows.filter(row => row.provider === "PayPal").length}</p></div>
    </div>
    {payments.isLoading ? <div className="rounded-2xl border p-8 text-sm text-muted-foreground">Loading unresolved payments…</div> : payments.isError ? <div role="alert" className="rounded-2xl border border-destructive/30 p-5 text-sm text-destructive">The reconciliation queue could not be loaded. Check payment table access and refresh.</div> : rows.length === 0 ? <div className="rounded-2xl border border-dashed p-10 text-center"><CheckCircle2 className="mx-auto h-8 w-8 text-muted-foreground"/><h3 className="mt-3 font-semibold">No unresolved provider payments</h3><p className="mt-1 text-sm text-muted-foreground">Pending M-PESA attempts and active PayPal reservations will appear here.</p></div> : <div className="grid gap-3">{rows.map(row => <article key={row.ledger + ":" + row.id} className="rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><div className="flex items-center gap-2"><span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold">{row.provider}</span><span className="text-xs text-muted-foreground">{row.ledger === "paypal" ? row.flow_type?.replaceAll("_", " ") : row.ledger + " payment"}</span></div><p className="mt-2 break-all text-sm font-semibold">{row.reference}</p><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="h-3.5 w-3.5"/>Created {new Date(row.created_at).toLocaleString("en-KE")}</p><p className="mt-1 text-xs text-muted-foreground">Last record update: {row.updated_at ? new Date(row.updated_at).toLocaleString("en-KE") : "Not available"}</p></div><div className="text-right"><p className="text-lg font-bold tabular-nums">{money(row.amount)}</p><p className="mt-1 inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400"><AlertCircle className="h-3.5 w-3.5"/>{row.status}</p></div></div>
      <div className="mt-4 flex justify-end border-t pt-3"><Button size="sm" variant="outline" disabled={busyId !== null} onClick={() => void check(row)}><RefreshCw className={`mr-2 h-3.5 w-3.5 ${busyId === row.id ? "animate-spin" : ""}`}/>Check with {row.provider}</Button></div>
    </article>)}</div>}
    <section className="space-y-3">
      <div><h3 className="font-semibold">PayPal webhook history</h3><p className="mt-1 text-sm text-muted-foreground">Recent verified events and processing outcomes. Failed events can be checked against their linked PayPal checkout when a session match is available.</p></div>
      {webhookEvents.isLoading ? <p className="rounded-xl border p-4 text-sm text-muted-foreground">Loading webhook history…</p> : webhookEvents.isError ? <p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">Webhook history is unavailable.</p> : !(webhookEvents.data?.length) ? <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">No PayPal webhook events have been recorded yet.</p> : <div className="grid gap-2">{webhookEvents.data.map((event: { id: string; eventType: string; eventId: string; receivedAt: string; processedAt?: string | null; status: string; error?: string | null; sessionId?: string | null }) => <article key={event.id} className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><p className="break-all text-sm font-semibold">{event.eventType}</p><p className="mt-1 break-all text-xs text-muted-foreground">{event.eventId}</p><p className="mt-1 text-xs text-muted-foreground">Received {new Date(event.receivedAt).toLocaleString("en-KE")}{event.processedAt ? " · Processed " + new Date(event.processedAt).toLocaleString("en-KE") : ""}</p></div><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${event.status === "processed" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : event.status === "failed" ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>{event.status}</span></div>
        {event.error && <p className="mt-2 break-words text-xs text-destructive">{event.error}</p>}
        {event.status === "failed" && event.sessionId && <div className="mt-3 flex justify-end"><Button size="sm" variant="outline" disabled={busyId !== null} onClick={async () => { setBusyId(event.id); try { const result = await reconcilePaypal({ data: { sessionId: event.sessionId! } }); toast.message("Linked checkout status: " + result.status); await Promise.all([webhookEvents.refetch(), payments.refetch()]); } catch (error) { toast.error(error instanceof Error ? error.message : "Linked checkout could not be reconciled."); } finally { setBusyId(null); } }}><RefreshCw className={`mr-2 h-3.5 w-3.5 ${busyId === event.id ? "animate-spin" : ""}`}/>Recheck linked checkout</Button></div>}
      </article>)}</div>}
    </section>
  </section>;
}
