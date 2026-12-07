import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const invoiceInput = z.object({ quoteId: z.string().uuid() });
export const sendProjectInvoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => invoiceInput.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Only the studio can issue project invoices.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: quote, error: quoteError } = await db.from("project_quotes").select("*").eq("id", data.quoteId).maybeSingle();
    if (quoteError || !quote || quote.status !== "sent") throw new Error("Only a newly sent quote can be invoiced.");
    const { data: project, error: projectError } = await db.from("client_projects").select("id,title,contact_name,contact_email").eq("id", quote.project_id).maybeSingle();
    if (projectError || !project?.contact_email) throw new Error("The project has no client email address for its invoice.");
    if (quote.invoice_email_status === "sent") return { emailStatus: "sent" as const };
    await db.from("project_quotes").update({ invoice_email_status: "pending", invoice_email_error: null }).eq("id", quote.id);
    const total = Number(quote.total_amount);
    const deposit = quote.payment_plan === "50_50" ? Math.ceil(total / 2) : total;
    const balance = quote.payment_plan === "50_50" ? total - deposit : 0;
    const money = (value: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(value);
    const date = (value: string) => new Date(value + "T12:00:00").toLocaleDateString("en-KE", { day: "2-digit", month: "long", year: "numeric" });
    try {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      const sent = await sendTemplateEmail("project-invoice", project.contact_email, {
        idempotencyKey: "project-invoice:" + quote.id,
        templateData: {
          name: project.contact_name,
          invoiceNumber: "MUCH-INV-" + quote.id.slice(0, 8).toUpperCase(),
          issueDate: new Date(quote.sent_at || quote.created_at).toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "long", year: "numeric" }),
          projectTitle: project.title,
          projectReference: "MUCH-" + project.id.slice(0, 8).toUpperCase(),
          scope: quote.scope,
          deliveryDate: quote.delivery_date ? date(quote.delivery_date) : undefined,
          total: money(total), deposit: money(deposit), balance: money(balance),
          paymentTerms: quote.payment_plan === "50_50" ? "50% deposit is due upon acceptance to commence work. The remaining 50% is due before final delivery." : "100% of the invoice amount is due upon acceptance before work commences.",
        },
      });
      const status = sent.sent ? "sent" : "suppressed";
      await db.from("project_quotes").update({ invoice_email_status: status, invoice_email_sent_at: sent.sent ? new Date().toISOString() : null, invoice_email_error: sent.sent ? null : "Recipient email is suppressed by the email provider." }).eq("id", quote.id);
      return { emailStatus: status as "sent" | "suppressed" };
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 500) : "Invoice email could not be sent.";
      await db.from("project_quotes").update({ invoice_email_status: "failed", invoice_email_error: message }).eq("id", quote.id);
      return { emailStatus: "failed" as const };
    }
  });
