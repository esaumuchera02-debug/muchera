import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { sendProjectInvoice } from "@/lib/project-invoices.functions";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Download, Plus, Trash2, Split, WalletCards, ShieldCheck, BriefcaseBusiness, Store } from "lucide-react";
import { normalizeProjectQuoteLineItems } from "@/lib/project-quote-line-items";
import { downloadBrandedDocument } from "@/lib/branded-document";

type Contract = { id: string; quote_id: string; version: number; terms_version: string; business_name: string; business_address: string; customer_name: string; customer_email: string; project_title: string; scope: string; total_amount: number; payment_plan: "50_50" | "full_upfront"; delivery_date: string | null; terms_snapshot: Record<string, unknown>; accepted_at: string };

type Quote = {
  id: string;
  project_id: string;
  total_amount: number;
  payment_plan: "50_50" | "full_upfront";
  scope: string;
  delivery_date: string | null;
  status: "draft" | "sent" | "accepted" | "declined" | "superseded";
  created_at: string;
  sent_at: string | null;
  responded_at: string | null;
  line_items?: Array<{ description: string; quantity: number; unit_price: number }>;
};

const quoteDb = supabase as unknown as {
  from: (table: "project_quotes" | "project_contracts") => any;
  rpc: (name: "respond_to_project_quote", args: { p_quote_id: string; p_accept: boolean; p_terms_accepted: boolean }) => Promise<{ data: unknown; error: { message: string } | null }>;
};

const quoteQuery = (projectId: string) => ({
  queryKey: ["project-quotes", projectId],
  queryFn: async (): Promise<Quote[]> => {
    const { data, error } = await quoteDb.from("project_quotes").select("*").eq("project_id", projectId).order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as Quote[];
  },
});

const money = (amount: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(amount);
const statusText: Record<Quote["status"], string> = { draft: "Draft", sent: "Awaiting your response", accepted: "Accepted", declined: "Declined", superseded: "Replaced by a newer quote" };

export function ProjectQuotes({ projectId, studio, project }: { projectId: string; studio: boolean; project?: { title: string; contact_name: string; contact_email: string; payment_preference?: string } }) {
  const client = useQueryClient();
  const quotes = useQuery(quoteQuery(projectId));
  const contracts = useQuery({ queryKey: ["project-contracts", projectId], queryFn: async (): Promise<Contract[]> => { const { data, error } = await quoteDb.from("project_contracts").select("*").eq("project_id", projectId).order("version", { ascending: false }); if (error) throw error; return (data ?? []) as Contract[]; } });
  const [termsAccepted, setTermsAccepted] = useState<Record<string, boolean>>({});
  const issueInvoice = useServerFn(sendProjectInvoice);
  const [lineItems, setLineItems] = useState([{ id: "item-1", description: "", quantity: "1", unitPrice: "" }]);
  const [plan, setPlan] = useState<"50_50" | "full_upfront">("50_50");
  const [scope, setScope] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [error, setError] = useState("");
  const [invoiceEmailStatus, setInvoiceEmailStatus] = useState<"sent" | "suppressed" | "failed" | null>(null);

  const sendQuote = useMutation({
    mutationFn: async () => {
      const normalized = normalizeProjectQuoteLineItems(lineItems);
      if (scope.trim().length < 10) throw new Error("Describe the agreed work in at least 10 characters.");
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please sign in again.");
      const { data, error: insertError } = await quoteDb.from("project_quotes").insert({
        project_id: projectId,
        total_amount: normalized.total,
        line_items: normalized.items,
        payment_plan: plan,
        scope: scope.trim(),
        delivery_date: deliveryDate || null,
        status: "sent",
        created_by: auth.user.id,
        sent_at: new Date().toISOString(),
      }).select("id").single();
      if (insertError || !data) throw new Error(insertError?.message ?? "The quote could not be saved.");
      const { error: supersedeError } = await quoteDb.from("project_quotes").update({ status: "superseded", updated_at: new Date().toISOString() }).eq("project_id", projectId).eq("status", "sent").neq("id", data.id);
      if (supersedeError) throw new Error("The new quote was saved, but older quote statuses could not be updated. Refresh before sending another quote.");
      const invoice = await issueInvoice({ data: { quoteId: data.id } });
      return invoice.emailStatus;
    },
    onSuccess: async (emailStatus) => {
      setLineItems([{ id: "item-1", description: "", quantity: "1", unitPrice: "" }]); setScope(""); setDeliveryDate(""); setError("");
      setInvoiceEmailStatus(emailStatus);
      await Promise.all([client.invalidateQueries({ queryKey: ["project-quotes", projectId] }), client.invalidateQueries({ queryKey: ["project", projectId] }), client.invalidateQueries({ queryKey: ["project-order-summary", projectId] }), client.invalidateQueries({ queryKey: ["projects"] })]);
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "The quote could not be sent."),
  });

  const respond = useMutation({
    mutationFn: async ({ quoteId, accept }: { quoteId: string; accept: boolean }) => {
      const { error: responseError } = await quoteDb.rpc("respond_to_project_quote", { p_quote_id: quoteId, p_accept: accept, p_terms_accepted: accept });
      if (responseError) throw new Error(responseError.message);
    },
    onSuccess: async () => {
      setError("");
      await Promise.all([client.invalidateQueries({ queryKey: ["project-quotes", projectId] }), client.invalidateQueries({ queryKey: ["project-contracts", projectId] }), client.invalidateQueries({ queryKey: ["project-messages", projectId] }), client.invalidateQueries({ queryKey: ["project-payment-quotes", projectId] }), client.invalidateQueries({ queryKey: ["project-order-summary", projectId] }), client.invalidateQueries({ queryKey: ["project", projectId] }), client.invalidateQueries({ queryKey: ["projects"] })]);
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : "Your response could not be saved."),
  });

  const current = (quotes.data ?? []).filter(quote => quote.status !== "superseded");
  const quoteDraftTotal = lineItems.reduce((sum, item) => sum + Math.max(0, Number(item.quantity || 0)) * Math.max(0, Number(item.unitPrice || 0)), 0);
  const quoteDraftDeposit = Math.ceil(quoteDraftTotal / 2);
  return <section className="mt-5 rounded-2xl border border-line bg-card p-5 sm:p-6" aria-label="Project quotations">
    <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">PROJECT AGREEMENT</p><h2 className="mt-1 font-display text-xl">Quotes &amp; payment terms</h2><p className="mt-1 text-sm text-muted-foreground">The agreed scope, total price and payment plan are recorded here. No payment is taken from this screen.</p></div>
    {quotes.isLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading quotes…</p> : quotes.isError ? <p role="alert" className="mt-4 text-sm text-destructive">Quotes could not be loaded. Refresh and try again.</p> : current.length === 0 ? <p className="mt-4 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">No formal quote has been sent yet.</p> : <div className="mt-4 space-y-3">{current.map(quote => <article key={quote.id} className="rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-display text-2xl">{money(Number(quote.total_amount))}</p><p className="mt-1 text-xs text-muted-foreground">{quote.payment_plan === "50_50" ? "50% deposit · 50% before final delivery" : "100% upfront"}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{statusText[quote.status]}</span></div>
      {quote.line_items?.length ? <div className="mt-3 overflow-hidden rounded-xl border border-line"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 bg-muted/40 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"><span>Item</span><span>Amount</span></div>{quote.line_items.map((item,index) => <div key={`${quote.id}-item-${index}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-t border-line px-3 py-2.5 text-sm"><span className="min-w-0"><span className="block font-medium">{item.description}</span><span className="text-xs text-muted-foreground">{item.quantity} × {money(Number(item.unit_price))}</span></span><span className="whitespace-nowrap font-semibold">{money(Number(item.quantity) * Number(item.unit_price))}</span></div>)}</div> : null}
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{quote.scope}</p>
      {quote.delivery_date && <p className="mt-3 text-xs text-muted-foreground">Target delivery: {new Date(quote.delivery_date + "T12:00:00").toLocaleDateString("en-KE", { day: "2-digit", month: "long", year: "numeric" })}</p>}
      {quote.sent_at && <p className="mt-2 text-xs text-muted-foreground">Sent {new Date(quote.sent_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" })}</p>}
      {!studio && quote.status === "sent" && <div className="mt-4 space-y-3"><label className="flex items-start gap-3 rounded-xl border border-line bg-muted/30 p-3 text-sm"><input type="checkbox" className="mt-1 h-4 w-4 accent-foreground" checked={!!termsAccepted[quote.id]} onChange={event => setTermsAccepted(current => ({ ...current, [quote.id]: event.target.checked }))} /><span>I have read the <a href="/terms" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">Muchera terms</a> and agree that this quote, scope, price and payment plan form the contract for this project. I understand changes require a new quote.</span></label><div className="flex flex-col gap-2 sm:flex-row"><Button type="button" variant="brand" size="pill" className="w-full sm:w-auto" disabled={respond.isPending || !termsAccepted[quote.id]} onClick={() => respond.mutate({ quoteId: quote.id, accept: true })}>{respond.isPending && respond.variables?.accept ? "Confirming agreement…" : "Accept quote & continue"}</Button><Button type="button" variant="outline" size="pill" className="w-full sm:w-auto" disabled={respond.isPending} onClick={() => respond.mutate({ quoteId: quote.id, accept: false })}>{respond.isPending && !respond.variables?.accept ? "Saving response…" : "Decline quote"}</Button></div><a href={`/projects?tab=connect&projectId=${encodeURIComponent(projectId)}&quoteId=${encodeURIComponent(quote.id)}`} className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-primary underline-offset-4 hover:underline">Request a tweak in Muchera Connect</a>{!termsAccepted[quote.id] && <p className="text-xs text-muted-foreground">Tick the agreement above to continue. You will review the payment options before paying.</p>}</div>}
      {quote.status === "accepted" && <div className="mt-3 rounded-xl border border-line bg-muted/20 p-4"><p className="text-sm font-semibold">Contract accepted and locked</p>{(() => { const contract = contracts.data?.find(item => item.quote_id === quote.id); if (!contract) return <p className="mt-1 text-xs text-muted-foreground">Contract record is syncing. Refresh this page shortly.</p>; const terms = contract.terms_snapshot; const price = terms["price"] as Record<string,unknown> | undefined; const parties = terms["parties"] as Record<string,string> | undefined; const rows = Object.entries(terms).filter(([key]) => !["parties","price","timeline","scope","line_items"].includes(key)).map(([key,value]) => ({ label: key.replaceAll("_"," "), value: typeof value === "string" ? value : JSON.stringify(value) ?? "" })); return <><p className="mt-1 text-xs text-muted-foreground">Version {contract.version} · Accepted {new Date(contract.accepted_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" })}</p><Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => downloadBrandedDocument({ kind: "CONTRACT", number: "MUCH-CTR-" + contract.id.slice(0,8).toUpperCase(), date: new Date(contract.accepted_at).toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "long", year: "numeric" }), recipient: contract.customer_name, email: contract.customer_email, title: contract.project_title, description: contract.scope, lines: [{ label: "Studio", value: contract.business_name }, { label: "Studio address", value: contract.business_address || "As shown in the studio profile" }, { label: "Accepted version", value: String(contract.version) }, { label: "Payment plan", value: contract.payment_plan === "50_50" ? "50% deposit + 50% balance" : "100% upfront" }, { label: "Deposit", value: money(Number(price?.["deposit_kes"] ?? 0)) }, { label: "Balance", value: money(Number(price?.["balance_kes"] ?? 0)) }, { label: "Target date", value: contract.delivery_date || "As agreed in project chat" }, { label: "Delivery timing", value: String((terms["timeline"] as Record<string,unknown> | undefined)?.["timing_condition"] ?? "As agreed in project chat") }, ...((terms["line_items"] as Array<{ description: string; quantity: number; unit_price: number }> | undefined) ?? []).map(item => ({ label: `${item.description} (${item.quantity} × ${money(Number(item.unit_price))})`, value: money(Number(item.quantity) * Number(item.unit_price)) })), ...rows, { label: "Customer", value: parties?.["customer"] || contract.customer_name }, { label: "Customer email", value: parties?.["customer_email"] || contract.customer_email }], totalLabel: "ACCEPTED CONTRACT VALUE", total: money(Number(contract.total_amount)), note: "This is the accepted contract snapshot. Any change requires a new quote version and acceptance.", studioAddress: contract.business_address })}><Download className="h-4 w-4" />Download accepted contract PDF</Button></>; })()}</div>}
      {(quote.status === "sent" || quote.status === "accepted") && <Button type="button" variant="outline" size="pill" className="mt-4" onClick={() => {
        try {
          const total = Number(quote.total_amount);
          const deposit = quote.payment_plan === "50_50" ? Math.ceil(total / 2) : total;
          const balance = quote.payment_plan === "50_50" ? total - deposit : 0;
          downloadBrandedDocument({
            kind: "INVOICE",
            number: "MUCH-INV-" + quote.id.slice(0, 8).toUpperCase(),
            date: new Date(quote.sent_at || quote.created_at).toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "long", year: "numeric" }),
            recipient: project?.contact_name || "Client",
            ...(project?.contact_email ? { email: project.contact_email } : {}),
            title: project?.title || "Creative project",
            description: quote.scope,
            lines: [
              { label: "Project reference", value: "MUCH-" + projectId.slice(0, 8).toUpperCase() },
              ...(quote.line_items ?? []).map(item => ({ label: `${item.description} (${item.quantity} × ${money(Number(item.unit_price))})`, value: money(Number(item.quantity) * Number(item.unit_price)) })),
              { label: "Payment plan", value: quote.payment_plan === "50_50" ? "50% deposit · 50% balance" : "100% upfront" },
              ...(quote.delivery_date ? [{ label: "Target delivery", value: new Date(quote.delivery_date + "T12:00:00").toLocaleDateString("en-KE", { day: "2-digit", month: "long", year: "numeric" }) }] : []),
              { label: "Deposit due", value: money(deposit) },
              { label: "Remaining balance", value: money(balance) },
            ],
            totalLabel: "TOTAL INVOICE AMOUNT",
            total: money(total),
            note: quote.payment_plan === "50_50" ? "A 50% deposit is due upon acceptance to commence work. The remaining 50% is due before final delivery." : "100% of the invoice amount is due upon acceptance before work commences. This invoice is not a payment receipt.",
          });
        } catch (error) { setError(error instanceof Error ? error.message : "The invoice could not be opened."); }
      }}><Download className="h-4 w-4" />Download invoice PDF</Button>}
    </article>)}</div>}
    {studio && <form className="mt-5 space-y-3 border-t border-line pt-5" onSubmit={event => { event.preventDefault(); setError(""); sendQuote.mutate(); }}>
      <h3 className="font-semibold">Prepare quote &amp; email invoice</h3><p className="text-sm text-muted-foreground">Add the work once, see the payment split update live, then send one clear quote and invoice to the client.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-3 sm:col-span-2"><div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">Quote items</span><Button type="button" size="sm" variant="outline" disabled={lineItems.length >= 30} onClick={() => setLineItems(current => [...current, { id: crypto.randomUUID(), description: "", quantity: "1", unitPrice: "" }])}><Plus className="mr-1 h-4 w-4" />Add item</Button></div>{lineItems.map((item,index) => <div key={item.id} className="grid min-w-0 grid-cols-2 gap-2 rounded-xl border border-line p-3">
          <label className="col-span-2 min-w-0 space-y-1 text-sm"><span className="font-medium">Description</span><input required maxLength={180} value={item.description} onChange={event => setLineItems(current => current.map(row => row.id === item.id ? { ...row, description: event.target.value } : row))} className="h-10 w-full min-w-0 rounded-lg border border-line bg-background px-3" placeholder="Design, printing, editing…" /></label>
          <label className="min-w-0 space-y-1 text-sm"><span className="font-medium">Quantity</span><input type="number" min="1" max="100000" step="1" required value={item.quantity} onChange={event => setLineItems(current => current.map(row => row.id === item.id ? { ...row, quantity: event.target.value } : row))} className="h-10 w-full min-w-0 rounded-lg border border-line bg-background px-3" /></label>
          <label className="min-w-0 space-y-1 text-sm"><span className="font-medium">Rate (KES)</span><input type="number" min="1" max="100000000" step="1" required value={item.unitPrice} onChange={event => setLineItems(current => current.map(row => row.id === item.id ? { ...row, unitPrice: event.target.value } : row))} className="h-10 w-full min-w-0 rounded-lg border border-line bg-background px-3" placeholder="e.g. 500" /></label>
          <div className="col-span-2 flex min-w-0 items-center justify-between gap-2 border-t border-line pt-2"><span className="text-sm font-semibold tabular-nums">{money(Math.max(0, Number(item.quantity || 0) * Number(item.unitPrice || 0)))}</span><Button type="button" variant="ghost" size="icon" aria-label={`Remove quote item ${index + 1}`} disabled={lineItems.length === 1} onClick={() => setLineItems(current => current.filter(row => row.id !== item.id))}><Trash2 className="h-4 w-4" /></Button></div></div>)}}<div className="rounded-xl border border-line bg-muted/30 p-4"><div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">Live quote total</span><span className="font-display text-xl font-semibold tabular-nums">{money(quoteDraftTotal)}</span></div><div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>{lineItems.length} {lineItems.length === 1 ? "item" : "items"} · {plan === "50_50" ? "50% deposit" : "Full amount upfront"}</span><span>{plan === "50_50" ? `Deposit ${money(quoteDraftDeposit)} · Balance ${money(quoteDraftTotal - quoteDraftDeposit)}` : `Due now ${money(quoteDraftTotal)}`}</span></div></div></div>
        <div className="space-y-2 sm:col-span-2"><span className="text-sm font-medium">Payment plan</span><div className="grid gap-3 sm:grid-cols-2"><button type="button" aria-pressed={plan === "50_50"} onClick={() => setPlan("50_50")} className={`flex min-h-[88px] items-center gap-3 rounded-xl border p-4 text-left transition-colors ${plan === "50_50" ? "border-foreground bg-muted/60 ring-1 ring-foreground" : "border-line bg-background hover:bg-muted/30"}`}><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted"><Split className="h-5 w-5" /></span><span className="min-w-0"><span className="block font-semibold">50/50 payment</span><span className="mt-1 block text-xs text-muted-foreground">Half to begin · half before final delivery</span></span>{plan === "50_50" && <span className="ml-auto text-xs font-semibold">Selected</span>}</button><button type="button" aria-pressed={plan === "full_upfront"} onClick={() => setPlan("full_upfront")} className={`flex min-h-[88px] items-center gap-3 rounded-xl border p-4 text-left transition-colors ${plan === "full_upfront" ? "border-foreground bg-muted/60 ring-1 ring-foreground" : "border-line bg-background hover:bg-muted/30"}`}><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted"><WalletCards className="h-5 w-5" /></span><span className="min-w-0"><span className="block font-semibold">100% upfront</span><span className="mt-1 block text-xs text-muted-foreground">Full amount before work begins</span></span>{plan === "full_upfront" && <span className="ml-auto text-xs font-semibold">Selected</span>}</button></div><div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3 text-[11px] text-muted-foreground"><span className="font-medium">Familiar platform models</span><span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" />Escrow.com</span><span className="inline-flex items-center gap-1.5"><BriefcaseBusiness className="h-3.5 w-3.5" />Upwork</span><span className="inline-flex items-center gap-1.5"><Store className="h-3.5 w-3.5" />Fiverr</span></div><p className="text-xs text-muted-foreground">These are reference platforms, not payment methods connected to this quote. Payments are handled through the options shown at checkout.</p></div>
        <label className="space-y-1 text-sm sm:col-span-2"><span className="font-medium">Agreed scope of work</span><Textarea required minLength={10} maxLength={5000} rows={4} value={scope} onChange={event => setScope(event.target.value)} placeholder="Describe deliverables, quantities, revisions and what is included…" /></label>
        <label className="space-y-1 text-sm"><span className="font-medium">Target delivery date (optional)</span><input type="date" value={deliveryDate} onChange={event => setDeliveryDate(event.target.value)} className="h-11 w-full rounded-xl border border-line bg-background px-3" /></label>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {invoiceEmailStatus === "sent" && <p role="status" className="text-sm text-green-700">Quote saved and invoice emailed to the client.</p>}
      {invoiceEmailStatus === "suppressed" && <p role="status" className="text-sm text-amber-700">Quote saved, but the email provider suppressed the client address. Check the saved email address and email suppression settings.</p>}
      {invoiceEmailStatus === "failed" && <p role="status" className="text-sm text-destructive">Quote saved, but invoice email delivery failed. Check Lovable email settings; the invoice can be retried after deployment.</p>}
      <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-muted-foreground">The client receives the quote and invoice by email and in their project space.</p><Button type="submit" variant="brand" size="pill" className="w-full sm:w-auto" disabled={sendQuote.isPending}>{sendQuote.isPending ? "Sending quote & invoice…" : `Send quote · ${money(quoteDraftTotal)}`}</Button></div>
    </form>}
    {!studio && error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
  </section>;
}
