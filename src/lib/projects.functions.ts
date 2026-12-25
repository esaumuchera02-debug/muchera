import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireRegisteredSupabaseAuth } from "./registered-account.middleware";
import { projectInput, projectUpdateInput, projectStatusLabels } from "./project-schemas";
import { serviceCatalog } from "./service-catalog";

const STUDIO_NOTIFICATION_EMAIL = process.env["ADMIN_NOTIFICATION_EMAIL"]?.trim() || "mucheramodani@outlook.com";

function queueProjectEmail(label: string, templateName: string, recipient: string, options: Parameters<typeof import("./email-templates/send-email").sendTemplateEmail>[2]) {
  void import("./email-templates/send-email")
    .then(({ sendTemplateEmail }) => sendTemplateEmail(templateName, recipient, options))
    .then(result => { if (!result.sent) console.warn(`[Muchera Connect] ${label} email was suppressed by the provider.`); })
    .catch(error => console.error(`[Muchera Connect] ${label} email failed after the record was saved:`, { errorType: error instanceof Error ? error.name : "unknown" }));
}


export const sendProjectMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const value = input as { projectId?: unknown; body?: unknown };
    if (typeof value?.projectId !== "string" || !/^[0-9a-f-]{36}$/i.test(value.projectId)) throw new Error("Invalid project.");
    if (typeof value?.body !== "string" || value.body.trim().length < 1 || value.body.trim().length > 5000) throw new Error("Write a message of up to 5,000 characters.");
    return { projectId: value.projectId, body: value.body.trim() };
  })
  .handler(async ({ data, context }) => {
    // Normalize again in the handler so tests and non-UI callers get the same persisted content.
    const messageBody = data.body.trim();
    // Persist first; notification delivery must never cause a successfully saved message to be reposted.
    const { data: message, error: messageError } = await (context.supabase as any).from("project_messages").insert({ project_id: data.projectId, sender_id: context.userId, body: messageBody }).select("id,created_at").single();
    if (messageError || !message) throw new Error("Message not sent. Check your connection and try again.");
    const { data: project, error: projectError } = await (context.supabase as any).from("client_projects").select("id,title,user_id,contact_name,contact_email").eq("id", data.projectId).single();
    if (projectError || !project) { console.error("[Muchera Connect] Message saved but project notification details were unavailable."); return { id: message.id, notificationEmail: "failed" as const }; }
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error) { console.error("[Muchera Connect] Message saved but sender role could not be verified."); return { id: message.id, notificationEmail: "failed" as const }; }
    const isStudioSender = !!role.data;
    const recipient = isStudioSender ? project.contact_email : STUDIO_NOTIFICATION_EMAIL;
    if (!recipient) { console.warn("[Muchera Connect] Message saved but no notification recipient is available."); return { id: message.id, notificationEmail: "failed" as const }; }
    const senderName = isStudioSender ? "Muchera studio" : project.contact_name;
    queueProjectEmail("message notification", "project-message", recipient, {
      idempotencyKey: "project-message:" + message.id,
      replyTo: isStudioSender ? undefined : project.contact_email,
      templateData: { name: isStudioSender ? project.contact_name : "Muchera studio", title: project.title, reference: project.id.slice(0, 8), senderName, note: messageBody.slice(0, 600), updatedAt: new Date(message.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT", projectUrl: isStudioSender ? "https://muchera.co.ke/projects/" + project.id : "https://muchera.co.ke/admin?tab=messages", isMessageNotification: true },
    });
    // The message is already persisted. Return without waiting for the email provider.
    return { id: message.id, notificationEmail: "queued" as const };
  });
export const submitProject = createServerFn({ method: "POST" }).middleware([requireRegisteredSupabaseAuth]).inputValidator((input: unknown) => projectInput.parse(input)).handler(async ({ data, context }) => {
  const result = await context.supabase.from("client_projects").insert({ ...data, user_id: context.userId }).select("id").single();
  if (result.error || !result.data) throw new Error("Your project could not be submitted. Please try again.");
  const studioEmail = STUDIO_NOTIFICATION_EMAIL;
  queueProjectEmail("new project", "new-project", studioEmail, {
    idempotencyKey: `new-project:${result.data.id}`,
    replyTo: data.contact_email,
    templateData: {
      title: data.title, name: data.contact_name, contactEmail: data.contact_email,
      serviceName: serviceCatalog.find(service => service.slug === data.service_slug)?.name ?? data.service_slug,
      reference: result.data.id.slice(0, 8),
      projectUrl: "https://muchera.co.ke/admin?tab=projects",
    },
  });
  return { ...result.data, notificationEmail: "queued" as const };
});
export const updateProject = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => projectUpdateInput.parse(input)).handler(async ({ data, context }) => {
  const access = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (access.error || !access.data) throw new Error("Only the studio can update project progress.");
  const { id, ...patch } = data;
  const result = await context.supabase.from("client_projects").update(patch).eq("id", id).select("id,title,contact_name,contact_email,status,progress_note,updated_at").single();
  if (result.error || !result.data) throw new Error("The project update could not be saved.");
  const project = result.data;
  try {
    const { sendTemplateEmail } = await import("./email-templates/send-email");
    const sent = await sendTemplateEmail("project-update", project.contact_email, {
      idempotencyKey: `project-update:${project.id}:${project.updated_at}`,
      templateData: {
        name: project.contact_name,
        title: project.title,
        reference: project.id.slice(0, 8),
        status: projectStatusLabels[patch.status],
        note: project.progress_note.trim() || `Project progress has been updated to ${projectStatusLabels[patch.status]}. Sign in to your project portal to review the latest details.`,
        updatedAt: new Date(project.updated_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT",
        projectUrl: `https://muchera.co.ke/projects/${project.id}`,
      },
    });
    return { id: project.id, emailStatus: sent.sent ? "sent" as const : "suppressed" as const };
  } catch {
    // The reply is already saved. Never encourage reposting it because email failed.
    return { id: project.id, emailStatus: "failed" as const };
  }
});