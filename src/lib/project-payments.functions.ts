import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { kenyanPhoneSchema } from "./project-schemas";

const requestInput = z.object({ quoteId: z.string().uuid(), paymentType: z.enum(["deposit", "full", "balance"]) });

export const requestProjectPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => requestInput.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Only the studio can request a project payment.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: quote, error: quoteError } = await db.from("project_quotes").select("*").eq("id", data.quoteId).maybeSingle();
    if (quoteError || !quote || quote.status !== "accepted") throw new Error("Only an accepted quote can be paid.");
    const { data: project, error: projectError } = await db.from("client_projects").select("id,title,contact_name,contact_email,contact_phone,payment_preference,status").eq("id", quote.project_id).maybeSingle();
    if (projectError || !project || project.payment_preference !== "direct") throw new Error("This project is not configured for direct studio M-PESA payments.");
    const phone = kenyanPhoneSchema.parse(project.contact_phone);
    const total = Number(quote.total_amount);
    if (!Number.isSafeInteger(total) || total <= 0 || (quote.payment_plan === "50_50" && total < 2)) throw new Error("The accepted quote has an invalid total for its payment plan.");
    const expectedType = quote.payment_plan === "full_upfront" ? "full" : "deposit";
    if (data.paymentType !== expectedType && !(quote.payment_plan === "50_50" && data.paymentType === "balance")) throw new Error("This payment step does not match the accepted quote.");
    if (data.paymentType === "balance") {
      const { data: deposit } = await db.from("project_payments").select("id").eq("quote_id", quote.id).eq("payment_type", "deposit").eq("status", "paid").maybeSingle();
      if (!deposit) throw new Error("The 50% deposit must be confirmed before requesting the balance.");
    }
    const { data: priorPaid } = await db.from("project_payments").select("id").eq("quote_id", quote.id).eq("payment_type", data.paymentType).eq("status", "paid").maybeSingle();
    if (priorPaid) throw new Error("This payment stage has already been paid.");
    const { data: pending } = await db.from("project_payments").select("id").eq("quote_id", quote.id).eq("payment_type", data.paymentType).eq("status", "pending").maybeSingle();
    if (pending) throw new Error("A payment prompt is already pending for this stage. Wait for its result before retrying.");
    const amount = data.paymentType === "full" ? total : data.paymentType === "deposit" ? Math.ceil(total / 2) : total - Math.ceil(total / 2);
    const { data: row, error: insertError } = await db.from("project_payments").insert({
      project_id: project.id, quote_id: quote.id, payment_type: data.paymentType, amount, phone, status: "pending", created_by: context.userId,
    }).select("id").single();
    if (insertError || !row) throw new Error("A payment record could not be created. Check for an existing pending prompt before retrying.");
    try {
      const { sendStkPush } = await import("./mpesa.server");
      const result = await sendStkPush({ phone, amount, accountReference: project.id.slice(0, 8), description: data.paymentType === "balance" ? "Muchera balance" : "Muchera deposit" });
      const { error: updateError } = await db.from("project_payments").update({ merchant_request_id: result.MerchantRequestID, checkout_request_id: result.CheckoutRequestID, updated_at: new Date().toISOString() }).eq("id", row.id);
      if (updateError) throw new Error("The STK prompt was sent, but its tracking record could not be updated. Do not send another prompt; contact the studio.");
      await db.from("client_projects").update({ payment_stage: data.paymentType === "balance" ? "final_due" : "awaiting_funding" }).eq("id", project.id);
      try {
        const { sendTemplateEmail } = await import("./email-templates/send-email");
        await sendTemplateEmail("project-update", project.contact_email, {
          idempotencyKey: `payment-request:${row.id}`,
          templateData: {
            name: project.contact_name || "there",
            title: project.title,
            reference: project.id.slice(0, 8),
            status: "Payment requested",
            note: `Muchera has requested your ${data.paymentType === "balance" ? "remaining balance" : data.paymentType === "full" ? "full upfront payment" : "50% commencement deposit"} of KES ${amount.toLocaleString("en-KE")}. An M-PESA prompt has been sent to your phone ending ${phone.slice(-4)}. Complete it only if you recognise this request.`,
            updatedAt: new Date().toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT",
            projectUrl: `https://muchera.co.ke/projects/${project.id}`,
          },
        });
      } catch (emailError) {
        console.error("[Payment request email] Could not notify client:", emailError);
      }
      return { requested: true, amount, phone };
    } catch (error) {
      // The network may fail after Safaricom has accepted the prompt. Keep the row pending
      // so a second request cannot accidentally charge the client twice. Reconcile manually.
      await db.from("project_payments").update({ result_description: error instanceof Error ? error.message : "STK result is uncertain; reconcile with Safaricom before retrying.", updated_at: new Date().toISOString() }).eq("id", row.id);
      throw error;
    }
  });
