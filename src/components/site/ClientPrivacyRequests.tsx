import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, CheckCircle2, Clock3, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getMyPrivacyDataRequests, getMyPrivacyRequestResponseUrl, requestMyPrivacyIdentityOtp, verifyMyPrivacyIdentityOtp } from "@/lib/privacy-data-requests.functions";

const statusLabels: Record<string, string> = {
  received: "Request received",
  identity_check: "Identity check",
  in_review: "Under review",
  partially_completed: "Partially completed",
  completed: "Completed",
  declined: "Unable to fulfil",
};
const identityLabels: Record<string, string> = {
  not_verified: "Not yet verified",
  verification_requested: "Verification requested",
  verified: "Verified",
};
const eventLabels: Record<string, string> = {
  request_received: "Request received",
  status_changed: "Request status updated",
  identity_status_changed: "Identity verification updated",
  decision_note_updated: "Studio review updated",\n  response_document_attached: "Final response document attached",
};

export function ClientPrivacyRequests() {
  const queryClient = useQueryClient();
  const [otpRequestId, setOtpRequestId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const requestOtp = useMutation({
    mutationFn: (requestId: string) => requestMyPrivacyIdentityOtp({ data: { reference: requestId } }),
    onSuccess: (_result, requestId) => { setOtpRequestId(requestId); setOtpCode(""); },
  });
  const downloadResponse = useMutation({\n    mutationFn: (reference: string) => getMyPrivacyRequestResponseUrl({ data: { reference } }),\n    onSuccess: result => { window.open(result.url, "_blank", "noopener,noreferrer"); },\n  });\n  const verifyOtp = useMutation({
    mutationFn: () => {
      if (!otpRequestId) throw new Error("Request a verification code first.");
      return verifyMyPrivacyIdentityOtp({ data: { reference: otpRequestId, code: otpCode } });
    },
    onSuccess: async () => {
      setOtpRequestId(null);
      setOtpCode("");
      await queryClient.invalidateQueries({ queryKey: ["client-privacy-requests"] });
    },
  });
  const requests = useQuery({
    queryKey: ["client-privacy-requests"],
    queryFn: () => getMyPrivacyDataRequests(),
    staleTime: 0,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  return <section className="rounded-2xl border border-line bg-card p-4 sm:p-5" aria-labelledby="client-privacy-heading">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><ShieldCheck className="h-5 w-5"/></span>
        <div><h2 id="client-privacy-heading" className="font-semibold">Privacy &amp; data requests</h2><p className="mt-1 max-w-xl text-sm text-muted-foreground">Request a copy of your personal data, ask us to correct it, or exercise another privacy right. Follow updates here.</p></div>
      </div>
      <Button asChild size="sm" variant="brand-outline"><Link to="/data-request">Make a request <ArrowRight className="ml-1 h-4 w-4"/></Link></Button>
    </div>
    {requests.isLoading ? <div className="mt-5 rounded-xl bg-muted/40 p-4 text-sm text-muted-foreground">Loading your privacy requests…</div>
      : requests.isError ? <div className="mt-5 flex gap-2 rounded-xl border border-destructive/30 p-4 text-sm" role="alert"><AlertCircle className="h-4 w-4 shrink-0 text-destructive"/><p>Your privacy requests could not be loaded. Refresh this section or try again shortly.</p></div>
      : !requests.data?.length ? <div className="mt-5 rounded-xl border border-dashed p-5 text-center"><p className="text-sm font-medium">No requests linked to this account yet</p><p className="mt-1 text-xs text-muted-foreground">Requests submitted using this account’s verified email will appear here. If you used another email, you can track that request in the Privacy Centre.</p><Button asChild className="mt-3" size="sm" variant="outline"><Link to="/data-request">Open Privacy Centre</Link></Button></div>
      : <div className="mt-5 space-y-3">{requests.data.map(request => <article key={request.id} className="rounded-xl border border-line p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-xs text-muted-foreground">Request reference</p><p className="mt-0.5 font-mono text-sm font-semibold">#{request.id.slice(0,8).toUpperCase()}</p><p className="mt-2 text-sm font-medium capitalize">{request.request_type.replaceAll("_"," ")}</p><p className="mt-1 text-xs text-muted-foreground">Submitted {new Date(request.created_at).toLocaleDateString("en-KE",{day:"numeric",month:"short",year:"numeric"})}</p></div>
          <div className="text-right"><span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-muted/40 px-3 py-1.5 text-xs font-semibold"><span className={request.status === "completed" ? "h-1.5 w-1.5 rounded-full bg-emerald-500" : "h-1.5 w-1.5 rounded-full bg-[var(--admin-accent)]"}/>{statusLabels[request.status] ?? request.status.replaceAll("_"," ")}</span><p className="mt-2 text-xs text-muted-foreground">Identity: {identityLabels[request.identity_status] ?? request.identity_status.replaceAll("_"," ")}</p></div>
        </div>
        {request.responseAvailable && <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3"><p className="text-sm font-medium">Your personal-data response is ready</p><p className="mt-1 text-xs text-muted-foreground">{request.responseFileName || "Your response PDF"} · Secure, time-limited download</p><Button type="button" size="sm" variant="brand" className="mt-3" disabled={downloadResponse.isPending} onClick={() => downloadResponse.mutate(request.id)}><ArrowRight className="mr-2 h-4 w-4"/>{downloadResponse.isPending ? "Preparing download…" : "Download response PDF"}</Button>{downloadResponse.isError && <p role="alert" className="mt-2 text-xs text-destructive">{downloadResponse.error instanceof Error ? downloadResponse.error.message : "The response could not be downloaded."}</p>}</div>}\n        {request.identity_status === "verification_requested" && <div className="mt-4 rounded-xl border border-[var(--admin-accent)]/30 bg-[var(--admin-accent-soft)] p-3"><p className="text-sm font-medium">Verify your identity</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">We'll email a six-digit one-time code to your verified account email. It expires in 10 minutes and does not approve the underlying data request.</p>{otpRequestId !== request.id ? <Button type="button" className="mt-3" size="sm" variant="brand" disabled={requestOtp.isPending} onClick={() => requestOtp.mutate(request.id)}>{requestOtp.isPending ? "Sending code…" : "Email me a verification code"}</Button> : <div className="mt-3 space-y-2"><label htmlFor={"privacy-otp-" + request.id} className="text-xs font-medium">Six-digit verification code</label><Input id={"privacy-otp-" + request.id} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otpCode} onChange={e => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000"/><div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="brand" disabled={verifyOtp.isPending || otpCode.length !== 6} onClick={() => verifyOtp.mutate()}>{verifyOtp.isPending ? "Verifying…" : "Verify code"}</Button><Button type="button" size="sm" variant="outline" disabled={requestOtp.isPending} onClick={() => requestOtp.mutate(request.id)}>Resend code</Button></div></div>}{requestOtp.isError && <p role="alert" className="mt-2 text-xs text-destructive">{requestOtp.error instanceof Error ? requestOtp.error.message : "We couldn't send the code."}</p>}{verifyOtp.isError && <p role="alert" className="mt-2 text-xs text-destructive">{verifyOtp.error instanceof Error ? verifyOtp.error.message : "The code could not be verified."}</p>}</div>}
        <div className="mt-4 border-t border-line pt-3"><p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Clock3 className="h-3.5 w-3.5"/>Request activity</p>
          {request.events.length ? <ol className="mt-3 space-y-3">{request.events.slice().reverse().map((event: { id: string; eventType: string; newStatus: string | null; newIdentityStatus: string | null; createdAt: string }) => <li key={event.id} className="flex gap-2.5 text-xs"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted"><CheckCircle2 className="h-3 w-3"/></span><div className="min-w-0"><p className="font-medium">{eventLabels[event.eventType] ?? event.eventType.replaceAll("_"," ")}</p><p className="mt-0.5 text-muted-foreground">{event.newStatus ? `${statusLabels[event.newStatus] ?? event.newStatus}` : event.newIdentityStatus ? `Identity: ${identityLabels[event.newIdentityStatus] ?? event.newIdentityStatus}` : "Your request was recorded."} · {new Date(event.createdAt).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short"})}</p></div></li>)}</ol> : <p className="mt-2 text-xs text-muted-foreground">Your request has been received. Updates will appear here.</p>}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">Last updated {new Date(request.updated_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short"})}</p>
      </article>)}</div>}
    <p className="mt-4 text-xs leading-relaxed text-muted-foreground">For your privacy, this view only shows requests submitted with your signed-in, verified email address. Internal studio notes and private request details are not displayed.</p>
  </section>;
}
