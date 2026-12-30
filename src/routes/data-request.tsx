import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { pageHead } from "@/lib/seo";
import { contact } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, ShieldCheck, CheckCircle2 } from "lucide-react";
import { lookupPrivacyDataRequest, submitPrivacyDataRequest } from "@/lib/privacy-data-requests.functions";

export const Route = createFileRoute("/data-request")({
  staticData: { sitemap: true },
  head: () => pageHead("/data-request", "Privacy Centre | MUCHERA ORIGIN", "Exercise your data protection rights, submit a privacy request and track its progress."),
  component: DataRequestPage,
});

function DataRequestPage() {
  const submit = useServerFn(submitPrivacyDataRequest);
  const lookup = useServerFn(lookupPrivacyDataRequest);
  const [lookupResult, setLookupResult] = useState<{ reference: string; requestType: string; status: string; identityStatus: string; receivedAt: string; updatedAt: string } | null>(null);
  const [lookupFailure, setLookupFailure] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [reference, setReference] = useState<string | null>(null);
  const [details, setDetails] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailure("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const value = (key: string) => String(form.get(key) ?? "");
    try {
      const result = await submit({ data: {
        requestType: value("requestType") as "access" | "correction" | "deletion" | "objection" | "restriction" | "withdrawal" | "portability" | "other",
        name: value("name"),
        email: value("email"),
        phone: value("phone"),
        recordReference: value("recordReference"),
        details: value("details"),
        website: value("website"),
      } });
      setReference(result.reference);
      formElement.reset();
      setDetails("");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Your request could not be submitted. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lookupBusy) return;
    setLookupBusy(true);
    setLookupFailure("");
    setLookupResult(null);
    const form = new FormData(event.currentTarget);
    try {
      const result = await lookup({ data: { reference: String(form.get("lookupReference") ?? ""), email: String(form.get("lookupEmail") ?? "") } });
      setLookupResult(result);
    } catch (error) {
      setLookupFailure(error instanceof Error ? error.message : "We couldn't check this request. Please try again.");
    } finally {
      setLookupBusy(false);
    }
  }

  if (reference) return <section className="container-x section-y"><div className="max-w-2xl rounded-2xl border border-line bg-paper-2 p-6 sm:p-8" role="status">
    <CheckCircle2 className="h-8 w-8" /><h1 className="mt-5 font-display text-3xl">Request received</h1>
    <p className="mt-3 leading-relaxed text-muted-foreground">Your privacy request has been recorded. Keep this reference for follow-up. We may contact you using the email address provided to verify your identity before disclosing or changing personal information.</p>
    <p className="mt-4 break-all text-sm font-semibold">Reference: {reference}</p>
    <p className="mt-4 text-sm text-muted-foreground">Receipt of a request does not mean it has been approved or that information has been deleted. We will assess the request and explain any lawful limits.</p>
    <Button className="mt-6" variant="brand-outline" onClick={() => setReference(null)}>Submit another request</Button>
  </div></section>;

  return <section className="container-x section-y"><div className="max-w-2xl">
    <p className="text-eyebrow text-muted-foreground">MUCHERA ORIGIN / PRIVACY</p>
    <h1 className="mt-6 font-display text-4xl sm:text-5xl">Your personal data rights</h1>
    <p className="mt-5 leading-relaxed text-muted-foreground">Use this Privacy Centre to request access, correction, deletion where permitted, restriction, objection, consent withdrawal or data portability, or to raise a privacy concern.</p>
    <div className="mt-8 rounded-2xl border border-line bg-paper-2 p-5 sm:p-7">
      <div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5" /><h2 className="font-display text-xl">Submit a privacy request</h2></div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Provide only enough information to help us locate the record. Do not submit passwords, M-Pesa PINs, one-time codes or copies of identity documents in this form. We will request proportionate verification separately if needed.</p>
      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div className="space-y-2"><Label htmlFor="requestType">What would you like to do?</Label><select id="requestType" name="requestType" required className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="access">Access my personal information</option><option value="correction">Correct inaccurate information</option><option value="deletion">Request deletion where permitted</option><option value="objection">Object to processing</option><option value="restriction">Restrict processing</option><option value="withdrawal">Withdraw consent</option><option value="portability">Receive / transfer my data (portability)</option><option value="other">Other privacy request or privacy complaint</option></select></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="name">Your name</Label><Input id="name" name="name" autoComplete="name" minLength={2} maxLength={160} required /></div>
          <div className="space-y-2"><Label htmlFor="email">Email address</Label><Input id="email" name="email" type="email" autoComplete="email" maxLength={254} required /></div>
        </div>
        <div className="space-y-2"><Label htmlFor="phone">Phone number (optional)</Label><Input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={30} /></div>
        <div className="space-y-2"><Label htmlFor="recordReference">Order or enquiry reference (optional)</Label><Input id="recordReference" name="recordReference" maxLength={160} /></div>
        <div className="space-y-2"><Label htmlFor="details">Tell us what you are requesting</Label><Textarea id="details" name="details" aria-describedby="details-hint" minLength={10} maxLength={2000} rows={5} required value={details} onChange={event => setDetails(event.target.value)} placeholder="Describe the information or record and the action you are requesting." />
          <p id="details-hint" className="text-xs text-muted-foreground">Please enter at least 10 characters so we can understand your request. {details.length}/2000 characters.</p></div>
        <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true"><Label htmlFor="website">Leave this field empty</Label><Input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
        {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
        <Button type="submit" variant="brand" size="lg" disabled={busy}>{busy ? "Submitting…" : "Submit privacy request"}</Button>
      </form>
    </div>
    <div className="mt-8 rounded-2xl border border-line p-5 sm:p-7">
      <h2 className="font-display text-xl">Track an existing request</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Enter the reference shown when you submitted the request and the same email address. Only the request type, current status and timestamps are shown.</p>
      <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={handleLookup}>
        <div className="space-y-2"><Label htmlFor="lookupReference">Request reference</Label><Input id="lookupReference" name="lookupReference" required type="text" placeholder="Paste your reference" /></div>
        <div className="space-y-2"><Label htmlFor="lookupEmail">Email address used</Label><Input id="lookupEmail" name="lookupEmail" type="email" required maxLength={254} placeholder="you@example.com" /></div>
        <div className="sm:col-span-2"><Button type="submit" variant="brand-outline" disabled={lookupBusy}>{lookupBusy ? "Checking…" : "Check request status"}</Button></div>
      </form>
      {lookupFailure && <p role="alert" className="mt-3 text-sm text-destructive">{lookupFailure}</p>}
      {lookupResult && <div className="mt-4 rounded-xl bg-paper-2 p-4" role="status"><p className="font-semibold">Request status: {lookupResult.status.replaceAll("_"," ")}</p><p className="mt-1 text-sm text-muted-foreground">Type: {lookupResult.requestType.replaceAll("_"," ")} · Identity: {lookupResult.identityStatus.replaceAll("_"," ")}</p><p className="mt-1 text-xs text-muted-foreground">Received {new Date(lookupResult.receivedAt).toLocaleString("en-KE")} · Updated {new Date(lookupResult.updatedAt).toLocaleString("en-KE")}</p></div>}
    </div>
    <div className="mt-8 space-y-4 text-sm leading-relaxed text-muted-foreground">
      <p>We assess requests under Kenya’s Data Protection Act, 2019. Some information may need to be retained for tax, accounting, payment reconciliation, fraud prevention, legal claims or other legal obligations. Where we cannot comply fully, we will explain why and consider whether use can be restricted.</p>
      <p>We may contact you to verify your identity and authority to act for another person. Please do not email identity documents unless we specifically request them through an appropriate channel.</p>
      <p>For more information, read our <Link to="/privacy" className="underline underline-offset-4">Privacy Policy</Link> or contact <a href={`mailto:${contact.email}`} className="underline underline-offset-4">{contact.email}</a>. You may also raise a complaint with the <a href="https://www.odpc.go.ke/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Office of the Data Protection Commissioner</a>.</p>
      <p className="flex items-center gap-2"><Mail className="h-4 w-4" />Requests are logged for authorised studio review. We verify identity and assess each request; submitting a form does not automatically disclose data or delete an account.</p>
    </div>
  </div></section>;
}
