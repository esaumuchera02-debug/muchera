import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { PaymentLedger } from "@/lib/mpesa.server";
import { reconcilePayment } from "@/lib/mpesa.server";

const db = supabaseAdmin as any;
const MAX_PER_RUN = 15;

async function authorized(request: Request): Promise<boolean> {
  const expected = process.env["MPESA_RECONCILIATION_SECRET"];
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!expected || !supplied) return false;
  const encoder = new TextEncoder();
  const [expectedHash, suppliedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
    crypto.subtle.digest("SHA-256", encoder.encode(supplied)),
  ]);
  const left = new Uint8Array(expectedHash);
  const right = new Uint8Array(suppliedHash);
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left[index]! ^ right[index]!;
  return mismatch === 0;
}

/** Scheduled server-side reconciliation; never accepts customer-supplied payment evidence. */
export const Route = createFileRoute("/api/mpesa/reconcile")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!process.env["MPESA_RECONCILIATION_SECRET"]) {
          return Response.json({ error: "Reconciliation is not configured." }, { status: 503 });
        }
        if (!(await authorized(request))) {
          return Response.json({ error: "Unauthorized." }, { status: 401 });
        }

        const ledgers: PaymentLedger[] = ["print", "project", "sale"];
        const results = await Promise.all(ledgers.map(async ledger => {
          const table = ledger === "print"
            ? "print_order_payments"
            : ledger === "project"
              ? "project_payments"
              : "custom_offer_sale_payments";
          const { data, error } = await db.from(table)
            .select("id,updated_at")
            .eq("status", "pending")
            .not("checkout_request_id", "is", null)
            .order("updated_at", { ascending: true })
            .limit(MAX_PER_RUN);
          if (error) throw new Error(`Could not list pending ${ledger} payments (database code ${error.code ?? "unknown"}).`);
          return (data ?? []).map((payment: { id: string; updated_at: string }) => ({
            ledger,
            id: payment.id,
            updatedAt: payment.updated_at,
          }));
        }));

        const pending = results.flat().sort((a, b) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt)).slice(0, MAX_PER_RUN);
        let cursor = 0;
        let failed = 0;
        const worker = async () => {
          while (cursor < pending.length) {
            const item = pending[cursor++]!;
            try {
              await reconcilePayment(item.ledger, item.id);
            } catch (error) {
              failed += 1;
              console.error("[M-PESA scheduled reconcile] Attempt failed", {
                ledger: item.ledger,
                paymentId: item.id,
                reason: error instanceof Error ? error.message.slice(0, 200) : "Unknown reconciliation error",
              });
            }
          }
        };
        await Promise.all(Array.from({ length: Math.min(3, pending.length) }, () => worker()));
        return Response.json({ ok: true, considered: pending.length, failed });
      },
    },
  },
});
