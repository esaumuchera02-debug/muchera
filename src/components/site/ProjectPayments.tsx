import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { kenyanPhoneSchema } from "@/lib/project-schemas";
import { PaymentProviderMark } from "@/components/site/PaymentProviderMark";
import { reconcileProjectPayments, requestProjectPayment } from "@/lib/project-payments.functions";
import { capturePayPalProjectInvoiceCheckout, createPayPalProjectInvoiceCheckout } from "@/lib/paypal-project-invoice.functions";
import { reconcilePaymentAsAdmin } from "@/lib/payment-reconciliation.functions";
import { AdminOfflinePaymentDialog } from "@/components/site/AdminOfflinePaymentDialog";

const quoteDb = supabase as any;

type Quote = { id: string; total_amount: number; payment_plan: "50_50" | "full_upfront"; status: string };
type Payment = { id: string; quote_id: string; payment_type: "deposit" | "full" | "balance"; amount: number; status: "pending" | "paid" | "failed"; payment_method?: "mpesa" | "paypal" | "cash" | "bank_transfer" | "direct_till"; paypal_session_id?: string | null; mpesa_receipt: string | null; receipt_email_status: "not_sent" | "pending" | "sent" | "failed" | "suppressed" | null; result_description: string | null; created_at: string; paid_at: string | null };

const money = (value: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(value);

export function ProjectPayments({ projectId, studio, compact = false }: { projectId: string; studio: boolean; compact?: boolean }) {
  const client = useQueryClient();
  const request = useServerFn(requestProjectPayment);
  const reconcile = useServerFn(reconcileProjectPayments);
  const createPayPal = useServerFn(createPayPalProjectInvoiceCheckout);
  const capturePayPal = useServerFn(capturePayPalProjectInvoiceCheckout);
  const reconcileAdminPayment = useServerFn(reconcilePaymentAsAdmin);
  const returnHandled = useRef(false);
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [paypalCheckout, setPaypalCheckout] = useState<{ approvalUrl: string; amountKes: number; amountUsd: string; exchangeRate: number; expiresAt: string } | null>(null);
  const [paypalSecondsLeft, setPaypalSecondsLeft] = useState(0);
  const [paypalExpired, setPaypalExpired] = useState(false);
  const [paypalLinkCopied, setPaypalLinkCopied] = useState(false);
  const [paypalReturnSessionId, setPaypalReturnSessionId] = useState<string | null>(null);
  const [paypalReturnMessage, setPaypalReturnMessage] = useState<string | null>(null);
  const [paypalReturnError, setPaypalReturnError] = useState<string | null>(null);
  const [paypalReturnBusy, setPaypalReturnBusy] = useState(false);
  const projectContact = useQuery({
    queryKey: ["project-payment-contact", projectId],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("client_projects").select("contact_phone").eq("id", projectId).maybeSingle();
      if (error) throw error;
      return (data?.contact_phone as string | null) ?? "";
    },
    staleTime: 60_000,
  });
  useEffect(() => {
    if (projectContact.data) setMpesaPhone(current => current || projectContact.data || "");
  }, [projectContact.data]);
  const quotes = useQuery({
    queryKey: ["project-payment-quotes", projectId],
    queryFn: async () => {
      const { data, error } = await quoteDb.from("project_quotes").select("id,total_amount,payment_plan,status").eq("project_id", projectId).eq("status", "accepted").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Quote[];
    },
    refetchInterval: 15000,
  });
  const payments = useQuery({
    queryKey: ["project-payments", projectId],
    queryFn: async () => {
      // Recover from a lost Safaricom callback; the list still loads if this check fails.
      await reconcile({ data: { projectId } }).catch(() => undefined);
      const { data, error } = await (supabase as any).from("project_payments").select("id,quote_id,payment_type,amount,status,payment_method,paypal_session_id,mpesa_receipt,receipt_email_status,result_description,created_at,paid_at").eq("project_id", projectId).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Payment[];
    },
    refetchInterval: 10000,
  });
  const offlineAudit = useQuery({
    queryKey: ["project-offline-payment-audit", projectId, payments.data?.map(item => item.id).join(",")],
    enabled: studio && !!payments.data?.length,
    queryFn: async () => {
      const ids = payments.data?.map(item => item.id) ?? [];
      if (!ids.length) return [];
      const { data, error } = await (supabase as any).from("offline_payment_audit")
        .select("payment_id,reference,notes,recorded_by,recorded_at,payment_method")
        .eq("ledger", "project").in("payment_id", ids);
      if (error) throw error;
      return data as { payment_id: string; reference: string | null; notes: string | null; recorded_by: string; recorded_at: string; payment_method: string }[];
    },
  });
  const offlineAuditFor = (paymentId: string) => offlineAudit.data?.find(row => row.payment_id === paymentId);

  const recoverPayPalReturn = async (sessionId: string) => {
    setPaypalReturnBusy(true);
    setPaypalReturnError(null);
    setPaypalReturnMessage("Checking PayPal and confirming your invoice payment…");
    try {
      const result = await capturePayPal({ data: { sessionId } });
      await Promise.all([
        client.invalidateQueries({ queryKey: ["project-payments", projectId] }),
        client.invalidateQueries({ queryKey: ["projects"] }),
        client.invalidateQueries({ queryKey: ["project", projectId] }),
        client.invalidateQueries({ queryKey: ["client-invoices"] }),
      ]);
      if (result.completed) {
        setPaypalReturnMessage("Payment confirmed. Your invoice has been updated.");
        setPaypalReturnSessionId(null);
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          if (params.get("session") === sessionId) {
            params.delete("paypal"); params.delete("session");
            const query = params.toString();
            window.history.replaceState({}, "", window.location.pathname + (query ? "?" + query : "") + window.location.hash);
          }
        }
        return;
      }
      setPaypalReturnMessage("This PayPal checkout expired without a completed payment. You can safely try again.");
      setPaypalReturnSessionId(null);
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        params.delete("paypal"); params.delete("session");
        const query = params.toString();
        window.history.replaceState({}, "", window.location.pathname + (query ? "?" + query : "") + window.location.hash);
      }
    } catch (error) {
      setPaypalReturnError(error instanceof Error ? error.message : "We could not confirm the PayPal payment yet.");
      setPaypalReturnMessage("Payment status is being protected while we verify PayPal. Do not start another payment.");
      setPaypalReturnSessionId(sessionId);
    } finally {
      setPaypalReturnBusy(false);
      await client.invalidateQueries({ queryKey: ["project-payments", projectId] });
    }
  };
  useEffect(() => {
    if (returnHandled.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session");
    const paypalState = params.get("paypal");
    if (paypalState === "cancel") {
      params.delete("paypal"); params.delete("session");
      const query = params.toString();
      window.history.replaceState({}, "", window.location.pathname + (query ? "?" + query : "") + window.location.hash);
      setPaypalReturnMessage("PayPal checkout was cancelled. No payment has been confirmed.");
      returnHandled.current = true;
      return;
    }
    if (paypalState !== "return" || !sessionId) return;
    returnHandled.current = true;
    setPaypalReturnSessionId(sessionId);
    void recoverPayPalReturn(sessionId);
  }, [capturePayPal, client, projectId]);
  useEffect(() => {
    if (!paypalCheckout) return;
    const update = () => {
      const remaining = Math.max(0, Math.ceil((new Date(paypalCheckout.expiresAt).getTime() - Date.now()) / 1000));
      setPaypalSecondsLeft(remaining);
      if (remaining === 0) {
        setPaypalExpired(true);
        void client.invalidateQueries({ queryKey: ["project-payments", projectId] });
        void client.invalidateQueries({ queryKey: ["project-payment-quotes", projectId] });
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [paypalCheckout, client, projectId]);
  const accepted = quotes.data?.[0];
  const quotePayments = useMemo(() => payments.data?.filter(item => item.quote_id === accepted?.id) ?? [], [payments.data, accepted?.id]);
  const depositPaid = quotePayments.some(item => item.payment_type === "deposit" && item.status === "paid");
  const fullPaid = quotePayments.some(item => item.payment_type === "full" && item.status === "paid");
  const balancePaid = quotePayments.some(item => item.payment_type === "balance" && item.status === "paid");
  const pending = quotePayments.some(item => item.status === "pending");
  const pendingPayPalPayment = quotePayments.find(item => item.status === "pending" && item.payment_method === "paypal" && item.paypal_session_id);
  const nextType = accepted?.payment_plan === "full_upfront" ? "full" : depositPaid ? "balance" : "deposit";
  const nextAmount = accepted ? nextType === "full" ? Number(accepted.total_amount) : nextType === "deposit" ? Math.ceil(Number(accepted.total_amount) / 2) : Number(accepted.total_amount) - Math.ceil(Number(accepted.total_amount) / 2) : 0;
  const mpesaPhoneValidation = kenyanPhoneSchema.safeParse(mpesaPhone);
  const mutation = useMutation({
    mutationFn: (paymentType: "deposit" | "full" | "balance") => request({ data: { quoteId: accepted!.id, paymentType, phone: mpesaPhone.trim() || undefined } }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["project-payments", projectId] }),
        client.invalidateQueries({ queryKey: ["project-payment-quotes", projectId] }),
        client.invalidateQueries({ queryKey: ["projects"] }),
        client.invalidateQueries({ queryKey: ["project", projectId] }),
        client.invalidateQueries({ queryKey: ["client-invoices"] }),
      ]);
    },
  });
  const paypalMutation = useMutation({
    mutationFn: (paymentType: "deposit" | "full" | "balance") => createPayPal({ data: { quoteId: accepted!.id, paymentType } }),
    onSuccess: (result) => { setPaypalCheckout(result); setPaypalLinkCopied(false); },
  });
  const adminReconcileMutation = useMutation({
    mutationFn: (paymentId: string) => reconcileAdminPayment({ data: { ledger: "project", paymentId } }),
    onSuccess: async result => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["project-payments", projectId] }),
        client.invalidateQueries({ queryKey: ["project-payment-quotes", projectId] }),
        client.invalidateQueries({ queryKey: ["projects"] }),
        client.invalidateQueries({ queryKey: ["client-invoices"] }),
      ]);
      if (result.status === "paid") setPaypalReturnMessage("Safaricom confirmed this invoice payment.");
      else if (result.status === "failed") setPaypalReturnMessage("Safaricom confirmed this payment attempt failed.");
      else setPaypalReturnMessage("Safaricom still shows this payment as pending. Do not request another payment.");
    },
  });
  const paypalStatusMutation = useMutation({
    mutationFn: (sessionId: string) => capturePayPal({ data: { sessionId } }),
    onSuccess: async (result) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["project-payments", projectId] }),
        client.invalidateQueries({ queryKey: ["project-payment-quotes", projectId] }),
        client.invalidateQueries({ queryKey: ["projects"] }),
        client.invalidateQueries({ queryKey: ["project", projectId] }),
        client.invalidateQueries({ queryKey: ["client-invoices"] }),
      ]);
      if (result.completed) setPaypalReturnMessage("PayPal payment confirmed. Your invoice has been updated.");
      else if ("expired" in result && result.expired) setPaypalReturnMessage("PayPal confirms this checkout is no longer active. You can now choose M-PESA or start a new PayPal checkout.");
      else setPaypalReturnMessage("PayPal still shows this checkout as pending. Your other payment options remain locked to prevent a duplicate payment.");
    },
  });
  if (quotes.isLoading || payments.isLoading) return <section className="mt-5 rounded-2xl border border-line bg-card p-5"><p className="text-sm text-muted-foreground">Loading payment status…</p></section>;
  if (quotes.isError || payments.isError) return <section className="mt-5 rounded-2xl border border-line bg-card p-5"><h2 className="font-display text-xl">Invoice payments</h2><p role="alert" className="mt-2 text-sm text-destructive">We couldn’t load your payment details right now. Your payment history has not been changed. Please try again or contact the studio if the problem continues.</p><Button type="button" variant="outline" className="mt-4" disabled={quotes.isFetching || payments.isFetching} onClick={() => { void quotes.refetch(); void payments.refetch(); }}>{quotes.isFetching || payments.isFetching ? "Checking…" : "Try again"}</Button></section>;
  if (!accepted) return null;
  const settled = accepted.payment_plan === "full_upfront" ? fullPaid : depositPaid && balancePaid;
  const label = (type: Payment["payment_type"]) => type === "full" ? "Full payment" : type === "deposit" ? "50% deposit" : "50% balance";
  return <section className="mt-5 rounded-2xl border border-line bg-card p-5 sm:p-6" aria-label="Project invoice payments">
    {!compact && <p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">INVOICE PAYMENT</p>}
    <h2 className="mt-1 font-display text-xl">{compact ? "Pay your next amount" : "Choose how to pay"}</h2>
    <p className="mt-1 text-sm text-muted-foreground">{compact ? "Choose M-PESA or PayPal. Your payment is confirmed after provider verification." : `Invoice total: ${money(Number(accepted.total_amount))}. Choose M-PESA or PayPal. Payments are confirmed only after the provider verifies the transaction.`}</p>
    {paypalReturnMessage && <div role="status" className="mt-4 rounded-xl border border-line bg-muted/40 p-3 text-sm">
      <p>{paypalReturnMessage}</p>
      {paypalReturnError && <p className="mt-2 text-xs text-destructive">{paypalReturnError}</p>}
      {paypalReturnSessionId && <Button type="button" variant="outline" size="pill" className="mt-3" disabled={paypalReturnBusy} onClick={() => void recoverPayPalReturn(paypalReturnSessionId)}>{paypalReturnBusy ? "Checking PayPal…" : "Check payment status again"}</Button>}
    </div>}
        {!compact && quotePayments.length > 0 && <div className="mt-4 space-y-2">{quotePayments.map(item => <article key={item.id} className="rounded-xl border border-line p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-medium">{label(item.payment_type)} · {money(Number(item.amount))}</p><p className="text-xs text-muted-foreground">{item.payment_method === "paypal" ? "PayPal" : item.payment_method === "mpesa" ? "M-PESA" : item.payment_method?.replaceAll("_", " ") ?? "M-PESA"}</p>{studio && offlineAuditFor(item.id) && <div className="mt-2 rounded-lg bg-muted/50 p-2 text-xs text-muted-foreground"><p>Reference: {offlineAuditFor(item.id)?.reference || "Not supplied"}</p>{offlineAuditFor(item.id)?.notes && <p className="mt-1">Internal note: {offlineAuditFor(item.id)?.notes}</p>}<p className="mt-1">Recorded {new Date(offlineAuditFor(item.id)!.recorded_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}</p></div>}<p className="mt-1 text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" })}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{item.status === "paid" ? "Paid" : item.status === "pending" ? `Awaiting ${item.payment_method === "paypal" ? "PayPal" : "M-PESA"}` : "Failed"}</span></div>{item.mpesa_receipt && <p className="mt-2 text-xs">Safaricom receipt: <strong>{item.mpesa_receipt}</strong></p>}{item.status === "failed" && item.result_description && <p className="mt-2 text-xs text-muted-foreground">{item.result_description}</p>}{item.status === "paid" && item.receipt_email_status && <p className="mt-2 text-xs text-muted-foreground">{item.receipt_email_status === "sent" ? "Email receipt sent." : item.receipt_email_status === "pending" || item.receipt_email_status === "not_sent" ? "Preparing your email receipt…" : item.receipt_email_status === "failed" ? "Payment confirmed. The email receipt could not be sent; please contact the studio." : "Payment confirmed. Email receipt is unavailable for this address."}</p>}{studio && item.status === "pending" && item.payment_method !== "paypal" && <Button type="button" variant="outline" size="sm" className="mt-3" disabled={adminReconcileMutation.isPending} onClick={() => adminReconcileMutation.mutate(item.id)}>{adminReconcileMutation.isPending ? "Checking Safaricom…" : "Check with Safaricom"}</Button>}</article>)}</div>}
    {pendingPayPalPayment && <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4" role="status"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold">PayPal payment pending</p><p className="mt-1 text-sm text-muted-foreground">{label(pendingPayPalPayment.payment_type)} · {money(Number(pendingPayPalPayment.amount))}</p><p className="mt-1 text-xs text-muted-foreground">Started {new Date(pendingPayPalPayment.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" })} EAT. Check PayPal status before choosing another payment method.</p></div><Button type="button" variant="outline" size="pill" disabled={paypalStatusMutation.isPending} onClick={() => void paypalStatusMutation.mutateAsync(pendingPayPalPayment.paypal_session_id!)}>{paypalStatusMutation.isPending ? "Checking PayPal…" : "Check PayPal status"}</Button></div>{paypalStatusMutation.isError && <p role="alert" className="mt-2 text-xs text-destructive">{paypalStatusMutation.error instanceof Error ? paypalStatusMutation.error.message : "Could not verify PayPal status. The payment remains locked for safety."}</p>}</div>}
    {pendingPayPalPayment && <p className="mt-3 rounded-lg bg-amber-500/5 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">M-PESA is paused because this PayPal checkout is still active. Check PayPal status above; M-PESA unlocks when PayPal confirms the checkout cannot complete.</p>}
    {settled ? <p className="mt-4 rounded-xl bg-muted/50 p-4 text-sm font-medium">This invoice is fully paid. {compact ? "No further payment is due." : "Your payment history is shown above."}</p> : <div className="mt-4">
      <p className="text-sm">{pending ? "A payment is already pending for this invoice. Check its status or complete the existing checkout before trying another method." : nextType === "balance" ? "Your deposit is confirmed. Pay the remaining balance before final delivery." : nextType === "full" ? "The full invoice amount is due under the accepted payment terms." : "Your 50% commencement deposit is due under the accepted payment terms."}</p>
      <div className="mt-3 max-w-sm space-y-2">
        <label htmlFor={`project-mpesa-phone-${projectId}`} className="text-sm font-medium">M-PESA phone number</label>
        <input id={`project-mpesa-phone-${projectId}`} type="tel" inputMode="tel" autoComplete="tel" value={mpesaPhone} onChange={event => setMpesaPhone(event.target.value)} placeholder="07XX XXX XXX" className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring" aria-describedby={`project-mpesa-help-${projectId}`} aria-invalid={!mpesaPhoneValidation.success} />
        <p id={`project-mpesa-help-${projectId}`} className="text-xs text-muted-foreground">Enter a Kenyan number (07…, 01… or 254…). This number receives the STK prompt. You can use a different number for this payment.</p>
        {!mpesaPhoneValidation.success && <p role="alert" className="text-xs text-destructive">{mpesaPhone.trim() ? mpesaPhoneValidation.error.issues[0]?.message : "Enter your M-PESA number to receive the payment prompt."}</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" size="pill" disabled={pending || mutation.isPending || paypalMutation.isPending || (nextType === "balance" && !depositPaid) || !mpesaPhoneValidation.success} onClick={() => mutation.mutate(nextType)}>
          <><PaymentProviderMark provider="mpesa" />{mutation.isPending ? "Sending prompt…" : studio ? `Send M-PESA · ${money(nextAmount)}` : `Pay with M-PESA · ${money(nextAmount)}`}</>
        </Button>
        <Button variant="brand" size="pill" disabled={pending || mutation.isPending || paypalMutation.isPending || (nextType === "balance" && !depositPaid)} onClick={() => paypalMutation.mutate(nextType)}>
          <><PaymentProviderMark provider="paypal" />{paypalMutation.isPending ? (studio ? "Creating PayPal link…" : "Opening PayPal…") : studio ? `Create PayPal link · ${money(nextAmount)}` : `Pay with PayPal · ${money(nextAmount)}`}</>
        </Button>
        {studio && !pending && <AdminOfflinePaymentDialog ledger="project" quoteId={accepted.id} paymentType={nextType} amount={nextAmount} label={label(nextType) + " · project invoice"}/>}
      </div>
      {paypalExpired && <p role="status" className="mt-3 text-xs text-muted-foreground">The Muchera timer has elapsed. It cannot cancel a PayPal order; check PayPal status before choosing another method.</p>}
      {paypalCheckout && <div className="mt-4 rounded-xl border border-line bg-muted/30 p-4">
        <p className="text-sm font-semibold">PayPal checkout amount</p>
        <p className="mt-1 text-lg font-semibold">{money(paypalCheckout.amountKes)} · USD {Number(paypalCheckout.amountUsd).toFixed(2)}</p>
        <p className="mt-1 text-xs text-muted-foreground">Locked exchange rate: 1 KES = {paypalCheckout.exchangeRate.toFixed(8)} USD. The amount will not change during this checkout.</p>
        <p className="mt-3 flex items-center gap-2 text-sm font-semibold tabular-nums"><span className="inline-block h-2 w-2 rounded-full bg-[var(--admin-accent)]" />{paypalSecondsLeft > 0 ? `Muchera checkout window · ${Math.floor(paypalSecondsLeft / 60).toString().padStart(2, "0")}:${(paypalSecondsLeft % 60).toString().padStart(2, "0")}` : "Muchera checkout window elapsed · verifying PayPal status"}</p>
        <p className="mt-1 text-xs text-muted-foreground">The timer is a Muchera status-check reminder, not a cancellation of the PayPal order. Payment options stay locked until PayPal confirms the final status.</p>
        {studio ? <div className="mt-3 space-y-2">
          <p className="text-sm font-medium">Share this secure PayPal link with the client.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="brand" size="pill" onClick={() => { void navigator.clipboard.writeText(paypalCheckout.approvalUrl).then(() => setPaypalLinkCopied(true)).catch(() => setPaypalLinkCopied(false)); }}> {paypalLinkCopied ? "Link copied" : "Copy PayPal link"}</Button>
          </div>
          <input aria-label="PayPal payment link" readOnly value={paypalCheckout.approvalUrl} className="h-10 w-full rounded-lg border border-input bg-background px-3 text-xs text-muted-foreground" onFocus={event => event.currentTarget.select()} />
        </div> : <Button className="mt-3 w-full sm:w-auto" variant="brand" size="pill" onClick={() => window.location.assign(paypalCheckout.approvalUrl)}>Continue to secure PayPal checkout</Button>}
      </div>}
      {mutation.isError && <p role="alert" className="mt-3 text-sm text-destructive">{mutation.error instanceof Error ? mutation.error.message : "The payment request failed."}</p>}{paypalMutation.isError && <p role="alert" className="mt-3 text-sm text-destructive">{paypalMutation.error instanceof Error ? paypalMutation.error.message : "PayPal checkout could not be started."}</p>}
      <p className="mt-3 text-xs text-muted-foreground">M-PESA uses the number entered above. {studio ? "Create a PayPal link to share with the client; they complete payment themselves." : "PayPal opens a secure PayPal-hosted checkout and does not require a phone number."} Do not start another payment while one is pending. A local timer cannot cancel a PayPal-hosted order.</p>
    </div>}
    {studio && <p className="mt-3 text-xs text-muted-foreground">Studio view: the same verified payment status is visible here and in the client portal.</p>}
  </section>;
}
