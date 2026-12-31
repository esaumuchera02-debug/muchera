import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertPhonePromptAllowance } from "./payment-prompt-limit.server";
import { kenyanPhoneSchema } from "./project-schemas";
import { isUniqueConstraintViolation } from "@/lib/payment-uniqueness";

const requestInput = z.object({ quoteId: z.string().uuid(), paymentType: z.enum(["deposit", "full", "balance"]), phone: z.string().trim().max(32).optional() });

export const requestProjectPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => requestInput.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const isAdmin = !role.error && !!role.data;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: quote, error: quoteError } = await db.from("project_quotes").select("*").eq("id", data.quoteId).maybeSingle();
    if (quoteError || !quote || quote.status !== "accepted") throw new Error("Only an accepted invoice can be paid.");
    const { data: project, error: projectError } = await db.from("client_projects")
      .select("id,user_id,title,contact_name,contact_email,contact_phone,payment_preference,status")
      .eq("id", quote.project_id).maybeSingle();
    if (projectError || !project) throw new Error("The project linked to this invoice could not be found.");
    if (!isAdmin && project.user_id !== context.userId) throw new Error("You do not have permission to pay this invoice.");
    if (!["direct", "discuss", "upfront"].includes(project.payment_preference)) throw new Error("This project uses an external payment arrangement. Please follow the agreed payment method in your project chat.");
    const savedPhoneResult = kenyanPhoneSchema.safeParse(project.contact_phone);
    if (!savedPhoneResult.success) throw new Error("Update the project's saved contact phone number before requesting an M-PESA prompt.");
    const phone = savedPhoneResult.data;
    if (data.phone?.trim()) {
      const requestedPhoneResult = kenyanPhoneSchema.safeParse(data.phone);
      if (!requestedPhoneResult.success || requestedPhoneResult.data !== phone) {
        throw new Error("For security, project invoice prompts can only be sent to the phone number saved on this project. Update the project contact details first if the number has changed.");
      }
    }
    const total = Number(quote.total_amount);
    if (!Number.isSafeInteger(total) || total <= 0 || (quote.payment_plan === "50_50" && total < 2)) throw new Error("The accepted invoice has an invalid total for its payment plan.");
    const expectedType = quote.payment_plan === "full_upfront" ? "full" : "deposit";
    if (data.paymentType !== expectedType && !(quote.payment_plan === "50_50" && data.paymentType === "balance")) throw new Error("This payment step does not match the accepted invoice.");
    if (data.paymentType === "balance") {
      const { data: deposit, error: depositError } = await db.from("project_payments").select("id").eq("quote_id", quote.id).eq("payment_type", "deposit").eq("status", "paid").maybeSingle();
      if (depositError) throw new Error("We could not verify the deposit. Please try again.");
      if (!deposit) throw new Error("The 50% deposit must be confirmed before paying the balance.");
    }
    const { data: priorPaid, error: priorPaidError } = await db.from("project_payments").select("id").eq("quote_id", quote.id).eq("payment_type", data.paymentType).eq("status", "paid").maybeSingle();
    if (priorPaidError) throw new Error("We could not verify whether this invoice stage has already been paid. Please try again.");
    if (priorPaid) throw new Error("This invoice payment stage has already been paid.");
    const { data: pending, error: pendingError } = await db.from("project_payments").select("id").eq("quote_id", quote.id).eq("payment_type", data.paymentType).eq("status", "pending").maybeSingle();
    if (pendingError) throw new Error("We could not check for an existing M-PESA prompt. Please try again.");
    if (pending) throw new Error("An M-PESA prompt is already pending for this invoice stage. Complete or cancel it before trying again.");
    const { data: recentAttempt, error: recentAttemptError } = await db.from("project_payments").select("created_at").eq("quote_id", quote.id).eq("payment_type", data.paymentType).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (recentAttemptError) throw new Error("We could not verify the last payment attempt. Please try again.");
    if (recentAttempt?.created_at && Date.now() - new Date(recentAttempt.created_at).getTime() < 60_000) throw new Error("Please wait one minute before requesting another M-PESA prompt for this invoice stage.");
    await assertPhonePromptAllowance(db, phone);
    const amount = data.paymentType === "full" ? total : data.paymentType === "deposit" ? Math.ceil(total / 2) : total - Math.ceil(total / 2);
    const { data: row, error: insertError } = await db.from("project_payments").insert({
      project_id: project.id, quote_id: quote.id, payment_type: data.paymentType, amount, phone, status: "pending", created_by: context.userId,
    }).select("id").single();
    if (insertError || !row) {
      if (isUniqueConstraintViolation(insertError)) throw new Error("An M-PESA prompt is already pending for this invoice stage. Check its status before retrying.");
      throw new Error("A payment record could not be created. Check for an existing pending prompt before retrying.");
    }
    try {
      const { sendStkPush } = await import("./mpesa.server");
      const result = await sendStkPush({ phone, amount, accountReference: project.id.slice(0, 8), description: data.paymentType === "balance" ? "Muchera balance" : data.paymentType === "full" ? "Muchera invoice" : "Muchera deposit" });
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
            status: "M-PESA payment prompt sent",
            note: `An M-PESA prompt for KES ${amount.toLocaleString("en-KE")} has been sent to the project phone ending ${phone.slice(-4)}. Complete it only if you recognise this Muchera invoice payment.`,
            updatedAt: new Date().toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT",
            projectUrl: `https://muchera.co.ke/projects/${project.id}`,
          },
        });
      } catch (emailError) {
        console.error("[Payment request email] Could not notify client.", { errorType: emailError instanceof Error ? emailError.name : "unknown" });
      }
      return { requested: true, amount, phone };
    } catch (error) {
      // A network failure after Safaricom accepts a prompt is ambiguous. Keep the record pending
      // to prevent a duplicate charge until the attempt has been reconciled.
      await db.from("project_payments").update({ result_description: error instanceof Error ? error.message : "STK result is uncertain; reconcile with Safaricom before retrying.", updated_at: new Date().toISOString() }).eq("id", row.id);
      throw error;
    }
  });

export const reconcileProjectPayments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ projectId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    // Read through the caller's session so row-level security limits this to their own payments.
    const { data: pending } = await (context.supabase as any).from("project_payments")
      .select("id").eq("project_id", data.projectId).eq("status", "pending");
    if (!pending?.length) return { checked: 0 };
    const { reconcilePayment } = await import("./mpesa.server");
    for (const row of pending) await reconcilePayment("project", row.id);
    return { checked: pending.length };
  });
