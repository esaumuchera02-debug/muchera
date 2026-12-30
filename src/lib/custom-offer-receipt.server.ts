import { supabaseAdmin } from "@/integrations/supabase/client.server";

const db = supabaseAdmin as any;
const money = (value: number) => "KES " + Number(value || 0).toLocaleString("en-KE");

export async function sendCustomOfferReceiptEmail(sale: any, paymentReceipt?: string | null) {
  // Resolve recipient and receipt details from the persisted sale, never from request data.
  const { data: savedSale, error: saleError } = await db.from("custom_offer_sales")
    .select("id,client_email,client_name,offer_number,line_items,subtotal,discount,amount_kes,payment_method,paid_at,status,receipt_email_status")
    .eq("id", sale?.id)
    .maybeSingle();
  if (saleError || !savedSale) {
    console.error("[CUSTOM OFFER RECEIPT EMAIL] Saved sale record unavailable.", { errorCode: saleError?.code ?? null });
    return { sent: false as const, reason: "sale_unavailable" as const };
  }
  if (savedSale.status !== "paid") return { sent: false as const, reason: "not_paid" as const };
  const now = new Date().toISOString();
  const staleBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  let { data: claimedSale, error: claimError } = await db.from("custom_offer_sales")
    .update({ receipt_email_status: "sending", receipt_email_error: null, updated_at: now })
    .eq("id", savedSale.id).in("receipt_email_status", ["pending", "failed"]).select("id").maybeSingle();
  if (!claimError && !claimedSale) {
    const retry = await db.from("custom_offer_sales")
      .update({ receipt_email_status: "sending", receipt_email_error: null, updated_at: now })
      .eq("id", savedSale.id).eq("receipt_email_status", "sending")
      .lt("updated_at", staleBefore).select("id").maybeSingle();
    claimedSale = retry.data;
    claimError = retry.error;
  }
  if (claimError || !claimedSale) return { sent: false as const, reason: "already_processed" as const };
  sale = savedSale;
  const email = String(sale.client_email || "").trim();
  if (!email) {
    await db.from("custom_offer_sales").update({ receipt_email_status: "not_provided", receipt_email_error: "No client email was supplied." }).eq("id", sale.id);
    return { sent: false as const, reason: "not_provided" as const };
  }

  try {
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const items = Array.isArray(sale.line_items) ? sale.line_items : [];
    const { buildBrandedPdf } = await import("@/lib/branded-pdf.server");
    const paymentDate = new Date(sale.paid_at || new Date().toISOString()).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT";
    const pdfItems = items.map((item: any, index: number) => ({
      label: `${index + 1}. ${item.description} (Qty ${item.quantity})`,
      value: money(Number(item.quantity) * Number(item.unitPrice)),
    }));
    const pdf = buildBrandedPdf({
      kind: "RECEIPT",
      number: String(sale.offer_number),
      date: paymentDate,
      recipient: String(sale.client_name || "Client"),
      email,
      title: "Custom offer payment receipt",
      description: "Payment received and recorded for the services listed below.",
      rows: [
        ...pdfItems,
        { label: "Subtotal", value: money(Number(sale.subtotal)) },
        { label: "Discount", value: "-" + money(Number(sale.discount)) },
        { label: "Payment method", value: String(sale.payment_method).replaceAll("_", " ").toUpperCase() },
        ...(paymentReceipt ? [{ label: "M-PESA receipt", value: paymentReceipt }] : []),
      ],
      totalLabel: "TOTAL PAID",
      total: money(Number(sale.amount_kes)),
      note: "This receipt confirms payment for the services described above.",
    });
    const result = await sendTemplateEmail("custom-offer-receipt", email, {
      idempotencyKey: "custom-offer-receipt:" + sale.id,
      attachments: [{ filename: String(sale.offer_number).replace(/[^a-zA-Z0-9-]/g, "_") + "-receipt.pdf", content: pdf, content_type: "application/pdf" }],
      templateData: {
        name: sale.client_name || "there",
        offerNumber: sale.offer_number,
        items,
        subtotal: Number(sale.subtotal),
        discount: Number(sale.discount),
        amount: Number(sale.amount_kes),
        paymentMethod: sale.payment_method,
        receipt: paymentReceipt || undefined,
        paymentDate,
      },
    });
    await db.from("custom_offer_sales").update({
      receipt_email_status: result.sent ? "sent" : "suppressed",
      receipt_email_sent_at: result.sent ? new Date().toISOString() : null,
      receipt_email_error: result.sent ? null : "Recipient email is suppressed by the email provider.",
      updated_at: new Date().toISOString(),
    }).eq("id", sale.id);
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Receipt email could not be sent.";
    console.error("[CUSTOM OFFER RECEIPT EMAIL] Sending failed.", { errorType: error instanceof Error ? error.name : "unknown" });
    await db.from("custom_offer_sales").update({ receipt_email_status: "failed", receipt_email_error: message.slice(0, 500), updated_at: new Date().toISOString() }).eq("id", sale.id);
    return { sent: false as const, reason: "failed" as const };
  }
}
