import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { verifyPayPalWebhook } from "@/lib/paypal.server";

const db = supabaseAdmin as any;
const MAX_WEBHOOK_BYTES = 64 * 1024;

async function readBody(request: Request) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_WEBHOOK_BYTES || !request.body) throw new Error("Invalid webhook body size.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_WEBHOOK_BYTES) {
        await reader.cancel();
        throw new Error("Invalid webhook body size.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export const Route = createFileRoute("/api/public/paypal/webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        let event: any;
        try {
          event = JSON.parse(await readBody(request));
        } catch {
          return Response.json({ error: "Invalid webhook payload." }, { status: 400 });
        }
        if (typeof event.id !== "string" || typeof event.event_type !== "string" || !event.resource) {
          return Response.json({ error: "Malformed PayPal event." }, { status: 400 });
        }

        try {
          const verified = await verifyPayPalWebhook({ headers: request.headers, event });
          if (!verified) return Response.json({ error: "Webhook signature verification failed." }, { status: 401 });
        } catch (error) {
          console.error("[PayPal webhook] Signature verification unavailable.", {
            errorType: error instanceof Error ? error.name : "unknown",
          });
          return Response.json({ error: "Webhook verification unavailable." }, { status: 503 });
        }

        const resource: any = event["resource"];
        const related = resource.supplementary_data?.related_ids as Record<string, unknown> | undefined;
        const orderId = typeof related?.["order_id"] === "string" ? related["order_id"] : null;
        const { error: eventInsertError } = await db.from("paypal_webhook_events").insert({
          paypal_event_id: event.id,
          event_type: event.event_type,
          resource_id: typeof resource.id === "string" ? resource.id : null,
          processing_status: "received",
        });
        if (eventInsertError) {
          if (eventInsertError.code === "23505") {
            const { data: priorEvent, error: priorError } = await db.from("paypal_webhook_events")
              .select("processing_status").eq("paypal_event_id", event.id).maybeSingle();
            if (priorError) return Response.json({ error: "Could not inspect the prior webhook attempt." }, { status: 500 });
            if (priorEvent?.processing_status === "processed" || priorEvent?.processing_status === "ignored") {
              return Response.json({ received: true, duplicate: true });
            }
            await db.from("paypal_webhook_events").update({
              processing_status: "received",
              processing_error: null,
            }).eq("paypal_event_id", event.id);
          } else {
            console.error("[PayPal webhook] Could not persist verified event.", { code: eventInsertError.code ?? "unknown" });
            return Response.json({ error: "Webhook event could not be recorded." }, { status: 500 });
          }
        }

        try {
          if (event.event_type === "PAYMENT.CAPTURE.COMPLETED" && orderId) {
            const { data: session, error: sessionError } = await db.from("paypal_payment_sessions")
              .select("*").eq("paypal_order_id", orderId).maybeSingle();
            if (sessionError) throw new Error("Could not load the matching checkout session.");
            if (session) {
              if (resource.status !== "COMPLETED" || resource.amount?.currency_code !== "USD" ||
                  resource.amount?.value !== Number(session.amount_usd).toFixed(2) ||
                  typeof resource.id !== "string") {
                throw new Error("PayPal capture amount, currency or status did not match the stored checkout.");
              }
              const now = new Date().toISOString();
              if (session.flow_type === "print_order") {
                const { error: settlementError } = await db.rpc("settle_paypal_print_order", {
                  p_session_id: session.id,
                  p_capture_id: resource.id,
                  p_amount_usd: Number(resource.amount.value),
                });
                if (settlementError) throw new Error("Could not settle the verified PayPal print order.");
                const { error: payerUpdateError } = await db.from("paypal_payment_sessions").update({
                  paypal_payer_id: resource.payer?.payer_id ?? null,
                  paypal_payer_email: resource.payer?.email_address ?? null,
                  updated_at: now,
                }).eq("id", session.id).eq("status", "completed");
                if (payerUpdateError) throw new Error("Print payment is settled, but PayPal payer details could not be saved.");
              } else {
                const { error: updateError } = await db.from("paypal_payment_sessions").update({
                  status: "completed",
                  paypal_capture_id: resource.id,
                  paypal_payer_id: resource.payer?.payer_id ?? null,
                  paypal_payer_email: resource.payer?.email_address ?? null,
                  paid_at: now,
                  updated_at: now,
                }).eq("id", session.id).in("status", ["created", "approved"]);
                if (updateError) throw new Error("Could not record the verified PayPal capture.");
              }

              if (session.flow_type === "custom_offer" && session.custom_offer_id) {
                const [{ data: offer, error: offerError }, { data: mpesaRows }, { data: paypalRows }] = await Promise.all([
                  db.from("custom_offers").select("id,total_amount,status").eq("id", session.custom_offer_id).maybeSingle(),
                  db.from("custom_offer_payments").select("amount").eq("offer_id", session.custom_offer_id).eq("status", "paid"),
                  db.from("paypal_payment_sessions").select("amount_kes").eq("custom_offer_id", session.custom_offer_id).eq("status", "completed"),
                ]);
                if (offerError || !offer) throw new Error("Could not load the custom offer for settlement.");
                const totalPaid = [...(mpesaRows ?? []).map((row: any) => Number(row.amount)), ...(paypalRows ?? []).map((row: any) => Number(row.amount_kes))]
                  .reduce((sum, value) => sum + value, 0);
                const nextStatus = totalPaid >= Number(offer.total_amount) ? "paid" : "partially_paid";
                const { error: offerUpdateError } = await db.from("custom_offers")
                  .update({ status: nextStatus, updated_at: now }).eq("id", offer.id).in("status", ["accepted", "partially_paid", "paid"]);
                if (offerUpdateError) throw new Error("Could not update the custom offer balance.");
              }
              if (session.flow_type === "project_invoice") {
                const paymentId = session.metadata?.project_payment_id;
                if (typeof paymentId !== "string") throw new Error("Project invoice payment ledger reference is missing.");
                const { error: paymentError } = await db.from("project_payments").update({
                  status: "paid", paid_at: now, updated_at: now,
                  result_description: "PayPal capture verified server-side.",
                }).eq("id", paymentId).eq("paypal_session_id", session.id).in("status", ["pending", "paid"]);
                if (paymentError) throw new Error("Could not settle the project invoice payment ledger.");
              }
            }
          } else if (event.event_type === "CHECKOUT.ORDER.APPROVED" && typeof resource.id === "string") {
            await db.from("paypal_payment_sessions").update({ status: "approved", updated_at: new Date().toISOString() })
              .eq("paypal_order_id", resource.id).eq("status", "created");
          } else if (event.event_type === "CHECKOUT.ORDER.VOIDED" && typeof resource.id === "string") {
            const { error: voidError } = await db.from("paypal_payment_sessions")
              .update({ status: "expired", updated_at: new Date().toISOString() })
              .eq("paypal_order_id", resource.id).in("status", ["created", "approved"]);
            if (voidError) throw new Error("Could not release the reservation for the verified voided PayPal order.");
          }

          await db.from("paypal_webhook_events").update({
            processing_status: "processed",
            processed_at: new Date().toISOString(),
          }).eq("paypal_event_id", event.id);
          return Response.json({ received: true });
        } catch (error) {
          console.error("[PayPal webhook] Verified event processing failed.", {
            eventType: event.event_type,
            errorType: error instanceof Error ? error.name : "unknown",
          });
          await db.from("paypal_webhook_events").update({
            processing_status: "failed",
            processing_error: error instanceof Error ? error.message.slice(0, 500) : "Processing failed",
          }).eq("paypal_event_id", event.id);
          return Response.json({ error: "Verified event processing failed." }, { status: 500 });
        }
      },
    },
  },
});
