import { supabaseAdmin } from "@/integrations/supabase/client.server";

const db = supabaseAdmin as any;
const money = (value: number) => "KES " + Number(value || 0).toLocaleString("en-KE");

export async function sendCustomOfferReceiptEmail(sale: any, paymentReceipt?: string | null) {
  const email = String(sale.client_email || "").trim();
  if (!email) {
    await db.from("custom_offer_sales").update({ receipt_email_status: "not_provided", receipt_email_error: "No client email was supplied." }).eq("id", sale.id);
    return { sent: false as const, reason: "not_provided" as const };
  }

  try {
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const items = Array.isArray(sale.line_items) ? sale.line_items : [];
    const result = await sendTemplateEmail("custom-offer-receipt", email, {
      idempotencyKey: "custom-offer-receipt:" + sale.id,
      templateData: {
        name: sale.client_name || "there",
        offerNumber: sale.offer_number,
        items,
        subtotal: Number(sale.subtotal),
        discount: Number(sale.discount),
        amount: Number(sale.amount_kes),
        paymentMethod: sale.payment_method,
        receipt: paymentReceipt || undefined,
        paymentDate: new Date(sale.paid_at || new Date().toISOString()).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT",
      },
    });
    await db.from("custom_offer_sales").update({
      receipt_email_status: result.sent ? "sent" : "suppressed",
      receipt_email_sent_at: result.sent ? new Date().toISOString() : null,
      receipt_email_error: result.sent ? null : "Recipient email is suppressed by the email provider.",
    }).eq("id", sale.id);
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Receipt email could not be sent.";
    console.error("[CUSTOM OFFER RECEIPT EMAIL] Sending failed:", message);
    await db.from("custom_offer_sales").update({ receipt_email_status: "failed", receipt_email_error: message.slice(0, 500) }).eq("id", sale.id);
    return { sent: false as const, reason: "failed" as const };
  }
}
