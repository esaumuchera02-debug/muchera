import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, Clock3, Download, Eye, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { attachPrivacyRequestResponse, updatePrivacyDataRequest } from "@/lib/privacy-data-requests.functions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type PrivacyRequest = {
  id: string;
  request_type: string;
  requester_name: string;
  requester_email: string;
  requester_phone: string | null;
  record_reference: string | null;
  request_details: string;
  status: "received" | "identity_check" | "in_review" | "partially_completed" | "completed" | "declined";
  identity_status: "not_verified" | "verification_requested" | "verified";
  decision_notes: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;\n  response_file_path?: string | null;\n  response_file_name?: string | null;\n  response_uploaded_at?: string | null;
};

const statusLabels: Record<PrivacyRequest["status"], string> = {
  received: "Received",
  identity_check: "Identity check",
  in_review: "In review",
  partially_completed: "Partially completed",
  completed: "Completed",
  declined: "Declined",
};

function responseTarget(row: PrivacyRequest): { label: string; due: Date | null; basis: string } {
  if (row.status === "completed" || row.status === "declined") return { label: "Closed", due: null, basis: "Request closed" };
  const type = row.request_type;
  const days = type === "access" ? 7
    : type === "correction" || type === "deletion" || type === "restriction" ? 14
    : type === "objection" ? (/marketing|promotional/i.test(row.request_details) ? 7 : 14)
    : type === "portability" ? 30 : null;
  if (days === null) return { label: type === "withdrawal" ? "Action promptly" : "Triage deadline", due: null, basis: "Assess the applicable legal timeline" };
  const due = new Date(row.created_at);
  due.setDate(due.getDate() + days);
  return { label: due.getTime() < Date.now() ? "Potentially overdue" : "Response target", due, basis: `${days}-day ODPC guidance target; confirm applicability and any permitted extension` };
}

export function AdminPrivacyCentre() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ status: PrivacyRequest["status"]; identity_status: PrivacyRequest["identity_status"]; decision_notes: string }>({
    status: "received", identity_status: "not_verified", decision_notes: "",
  });
  const requests = useQuery({
    queryKey: ["admin-privacy-requests"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("privacy_data_requests").select("*").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as PrivacyRequest[];
    },
  });
  const events = useQuery({
    queryKey: ["admin-privacy-request-events", selectedId],
    enabled: !!selectedId,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("privacy_data_request_events").select("id,event_type,old_status,new_status,old_identity_status,new_identity_status,created_at").eq("request_id", selectedId).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!selectedId) throw new Error("Select a request first.");
      await updatePrivacyDataRequest({ data: { reference: selectedId, status: draft.status, identityStatus: draft.identity_status, decisionNotes: draft.decision_notes } });
    },
    onSuccess: async () => {
      toast.success("Privacy request updated.");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-privacy-requests"] }),
        qc.invalidateQueries({ queryKey: ["admin-privacy-request-events", selectedId] }),
      ]);
    },
    onError: () => toast.error("Could not update the privacy request. Check your admin access and try again."),
  });

  const selected = requests.data?.find(row => row.id === selectedId) ?? null;
  function openRequest(row: PrivacyRequest) {
    setSelectedId(row.id);
    setDraft({ status: row.status, identity_status: row.identity_status, decision_notes: row.decision_notes ?? "" });
  }
  async function uploadResponse(file: File | undefined) {\n    if (!selected || !file) return;\n    if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) { toast.error("Choose a PDF no larger than 10 MB."); return; }\n    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-140) || "privacy-response.pdf";\n    const path = `requests/${selected.id}/${crypto.randomUUID()}-${safeName}`;\n    const { error } = await supabase.storage.from("privacy-request-responses").upload(path, file, { contentType: "application/pdf", upsert: false });\n    if (error) { toast.error("The response PDF could not be uploaded. Check the privacy response storage migration and admin access."); return; }\n    try {\n      await attachPrivacyRequestResponse({ data: { reference: selected.id, path, fileName: file.name } });\n      toast.success("Response document attached securely.");\n      await qc.invalidateQueries({ queryKey: ["admin-privacy-requests"] });\n    } catch (error) {\n      await supabase.storage.from("privacy-request-responses").remove([path]);\n      toast.error(error instanceof Error ? error.message : "The response document could not be attached.");\n    }\n  }\n\n  function exportRequestRegister() {
    const rows = requests.data ?? [];
    const header = ["Reference","Type","Name","Email","Status","Identity","Received","Updated"];
    const csv = [header, ...rows.map(r => [r.id,r.request_type,r.requester_name,r.requester_email,r.status,r.identity_status,r.created_at,r.updated_at])]
      .map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "muchera-privacy-request-register.csv"; anchor.click();
    URL.revokeObjectURL(url);
  }

  return <section className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">GOVERNANCE / DATA SUBJECT RIGHTS</p><h2 className="mt-1 font-display text-2xl">Privacy Centre</h2><p className="mt-1 text-sm text-muted-foreground">Review, verify and document client privacy requests. Submission never triggers automatic deletion.</p></div>
      <Button variant="outline" onClick={exportRequestRegister} disabled={!requests.data?.length}><Download className="mr-2 h-4 w-4"/>Export register</Button>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      {(["received","identity_check","in_review"] as const).map(status => <div key={status} className="rounded-2xl border bg-card p-4"><p className="text-sm text-muted-foreground">{statusLabels[status]}</p><p className="mt-1 font-display text-2xl">{requests.data?.filter(row => row.status === status).length ?? "—"}</p></div>)}
    </div>
    {requests.isLoading ? <div className="rounded-2xl border p-8 text-sm text-muted-foreground">Loading privacy requests…</div> : requests.isError ? <p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">Privacy requests could not be loaded. Check that the privacy workflow migration has been applied and refresh.</p> : (requests.data?.length ?? 0) === 0 ? <div className="rounded-2xl border border-dashed p-8 text-center"><ShieldCheck className="mx-auto h-7 w-7 text-muted-foreground"/><p className="mt-3 font-medium">No privacy requests yet</p><p className="mt-1 text-sm text-muted-foreground">New requests submitted through the public form will appear here.</p></div> : <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(340px,.9fr)]">
      <div className="space-y-2">{requests.data?.map(row => <button key={row.id} type="button" onClick={() => openRequest(row)} className={`w-full rounded-2xl border p-4 text-left transition-colors hover:bg-muted/50 ${selectedId === row.id ? "border-[var(--admin-accent)] bg-muted/40" : "bg-card"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{row.requester_name}</span><span className="rounded-full border px-2.5 py-1 text-xs">{statusLabels[row.status]}</span></div>
        <p className="mt-1 text-sm text-muted-foreground">{row.request_type.replace("_"," ")} · {row.requester_email}</p>
        <p className="mt-2 text-xs text-muted-foreground">Received {new Date(row.created_at).toLocaleString("en-KE")}</p><p className={`mt-1 text-xs ${responseTarget(row).label === "Potentially overdue" ? "font-semibold text-destructive" : "text-muted-foreground"}`}>{responseTarget(row).label}{responseTarget(row).due ? ` · ${responseTarget(row).due!.toLocaleDateString("en-KE")}` : ""}</p>
      </button>)}</div>
      <div className="min-w-0 rounded-2xl border bg-card p-4 sm:p-5">
        {!selected ? <div className="py-10 text-center text-sm text-muted-foreground"><Eye className="mx-auto mb-3 h-6 w-6"/>Select a request to review it.</div> : <>
          <div className="flex items-center justify-between gap-2"><h3 className="font-display text-xl">Request details</h3><span className="text-xs text-muted-foreground">#{selected.id.slice(0,8)}</span></div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{selected.requester_name}</dd></div><div><dt className="text-muted-foreground">Email</dt><dd className="break-all font-medium">{selected.requester_email}</dd></div><div><dt className="text-muted-foreground">Phone</dt><dd>{selected.requester_phone || "Not provided"}</dd></div><div><dt className="text-muted-foreground">Record reference</dt><dd>{selected.record_reference || "Not provided"}</dd></div></dl>
          <div className="mt-4 rounded-xl bg-muted/50 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Client request</p><p className="mt-2 whitespace-pre-wrap text-sm">{selected.request_details}</p></div><div className="mt-3 rounded-xl border p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Response timing</p><p className="mt-1 text-sm font-medium">{responseTarget(selected).label}{responseTarget(selected).due ? ` · ${responseTarget(selected).due!.toLocaleDateString("en-KE")}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">{responseTarget(selected).basis}. Track the statutory clock from receipt and obtain legal advice where an extension, refusal or exception may apply.</p></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm"><span className="font-medium">Request status</span><select className="h-10 w-full rounded-lg border bg-background px-3" value={draft.status} onChange={e => setDraft(v => ({...v,status:e.target.value as PrivacyRequest["status"]}))}>{Object.entries(statusLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className="space-y-1.5 text-sm"><span className="font-medium">Identity verification</span><select className="h-10 w-full rounded-lg border bg-background px-3" value={draft.identity_status} onChange={e => setDraft(v => ({...v,identity_status:e.target.value as PrivacyRequest["identity_status"]}))}><option value="not_verified">Not verified</option><option value="verification_requested">Request client confirmation</option><option value="verified" disabled>Verified by client account</option></select><p className="text-xs text-muted-foreground">Request confirmation here. The client must sign in with the same verified email and confirm in their portal; admins cannot mark identity as verified manually.</p></label>
          </div>
          <div className="mt-4 rounded-xl border p-3"><p className="text-sm font-medium">Client response document</p><p className="mt-1 text-xs text-muted-foreground">Attach the final client-facing PDF (maximum 10 MB). It is stored privately and only the verified requester can download it after completion.</p>{selected.response_file_path ? <p className="mt-2 break-all text-xs text-emerald-700">Attached: {selected.response_file_name || "Response PDF"}</p> : <p className="mt-2 text-xs text-muted-foreground">No response document attached yet.</p>}<input className="mt-3 block w-full text-xs file:mr-3 file:rounded-lg file:border file:bg-muted file:px-3 file:py-2" type="file" accept="application/pdf,.pdf" disabled={selected.identity_status !== "verified"} onChange={e => { void uploadResponse(e.target.files?.[0]); e.currentTarget.value = ""; }}/></div>\n          <label className="mt-4 block space-y-1.5 text-sm"><span className="font-medium">Decision / action notes</span><textarea className="min-h-24 w-full rounded-lg border bg-background p-3" maxLength={2000} value={draft.decision_notes} onChange={e => setDraft(v => ({...v,decision_notes:e.target.value}))} placeholder="Record verification outcome, lawful exception, systems checked and actions taken. Avoid passwords, IDs or unnecessary sensitive details."/></label>
          <Button className="mt-4 w-full" variant="brand" onClick={() => save.mutate()} disabled={save.isPending || draft.identity_status !== "verified" && ["partially_completed","completed","declined"].includes(draft.status) || draft.status === "completed" && selected.request_type === "access" && !selected.response_file_path}>{save.isPending ? "Saving…" : "Save review"}</Button>
          {draft.identity_status !== "verified" && ["partially_completed","completed","declined"].includes(draft.status) && <p className="mt-2 text-xs text-amber-700">Verify the requester before recording a final or partial decision.</p>}{draft.status === "completed" && selected.request_type === "access" && !selected.response_file_path && <p className="mt-2 text-xs text-amber-700">Attach the client’s personal-data response PDF before completing an access request.</p>}
          <div className="mt-6 border-t pt-4"><h4 className="flex items-center gap-2 text-sm font-semibold"><Clock3 className="h-4 w-4"/>Audit history</h4>{events.isLoading ? <p className="mt-2 text-xs text-muted-foreground">Loading history…</p> : events.isError ? <p className="mt-2 text-xs text-muted-foreground">Audit history unavailable. Confirm the migration has been applied.</p> : <ol className="mt-3 space-y-3">{events.data?.map((event: any) => <li key={event.id} className="flex gap-2 text-xs"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--admin-accent)]"/><div><p className="font-medium">{event.event_type.replaceAll("_"," ")}</p><p className="mt-0.5 text-muted-foreground">{event.old_status && event.new_status ? `${event.old_status} → ${event.new_status}` : event.old_identity_status && event.new_identity_status ? `${event.old_identity_status} → ${event.new_identity_status}` : new Date(event.created_at).toLocaleString("en-KE")}</p></div></li>)}</ol>}</div>
        </>}
      </div>
    </div>}
  </section>;
}
