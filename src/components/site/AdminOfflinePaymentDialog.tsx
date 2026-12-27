import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { recordOfflinePaymentAsAdmin } from "@/lib/offline-payment.functions";

type Method = "cash" | "bank_transfer" | "direct_till";
type Props = {
  ledger: "print" | "project";
  orderId?: string;
  quoteId?: string;
  paymentType?: "deposit" | "full" | "balance";
  amount: number;
  label: string;
  disabled?: boolean;
  onRecorded?: () => void;
};

const money = (amount: number) => "KES " + Number(amount).toLocaleString("en-KE");

export function AdminOfflinePaymentDialog({ ledger, orderId, quoteId, paymentType, amount, label, disabled, onRecorded }: Props) {
  const qc = useQueryClient();
  const record = useServerFn(recordOfflinePaymentAsAdmin);
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<Method>("cash");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (ledger === "print") {
        if (!orderId) throw new Error("Print order reference is missing.");
        await record({ data: { ledger: "print", orderId, method, reference: reference.trim() || undefined, notes: notes.trim() || undefined } });
      } else {
        if (!quoteId || !paymentType) throw new Error("Project invoice stage is missing.");
        await record({ data: { ledger: "project", quoteId, paymentType, method, reference: reference.trim() || undefined, notes: notes.trim() || undefined } });
      }
      toast.success("Offline payment recorded: " + money(amount) + ".");
      setOpen(false);
      setReference("");
      setNotes("");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-payment-reconciliation"] }),
        qc.invalidateQueries({ queryKey: ["admin", "print-orders"] }),
        qc.invalidateQueries({ queryKey: ["admin", "print-order-payments"] }),
        qc.invalidateQueries({ queryKey: ["project-payments"] }),
        qc.invalidateQueries({ queryKey: ["project-payment-quotes"] }),
        qc.invalidateQueries({ queryKey: ["projects"] }),
        qc.invalidateQueries({ queryKey: ["admin", "projects"] }),
        qc.invalidateQueries({ queryKey: ["finance"] }),
      ]);
      onRecorded?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Offline payment could not be recorded.");
    } finally {
      setSaving(false);
    }
  }

  return <Dialog open={open} onOpenChange={next => { if (!saving) setOpen(next); }}>
    <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => setOpen(true)}>Record offline payment</Button>
    <DialogContent className="max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Record offline payment</DialogTitle>
        <DialogDescription>{label}. Confirm receipt of {money(amount)} before saving. This action creates an auditable paid record and updates the order or invoice.</DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5"><label htmlFor={ledger + "-offline-method"} className="text-sm font-medium">Payment method</label><select id={ledger + "-offline-method"} value={method} onChange={event => setMethod(event.target.value as Method)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option><option value="direct_till">Direct Till</option></select></div>
        <div className="space-y-1.5"><label htmlFor={ledger + "-offline-reference"} className="text-sm font-medium">Transaction / receipt reference <span className="text-muted-foreground">{method === "cash" ? "(optional)" : "(required)"}</span></label><Input id={ledger + "-offline-reference"} value={reference} onChange={event => setReference(event.target.value)} maxLength={160} required={method !== "cash"} placeholder="Bank reference or Direct Till receipt"/></div>
        <div className="space-y-1.5"><label htmlFor={ledger + "-offline-notes"} className="text-sm font-medium">Internal note <span className="text-muted-foreground">(optional)</span></label><textarea id={ledger + "-offline-notes"} value={notes} onChange={event => setNotes(event.target.value)} maxLength={1000} rows={3} placeholder="Who received it, when, or other reconciliation details" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"/></div>
        <div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Amount to record</p><p className="mt-1 text-lg font-semibold tabular-nums">{money(amount)}</p><p className="mt-1 text-xs text-muted-foreground">Recorded by your signed-in admin account. A pending provider payment blocks this action.</p></div>
        <DialogFooter><Button type="button" variant="outline" disabled={saving} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Recording…" : "Confirm payment received"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
