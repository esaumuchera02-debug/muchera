import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireRegisteredSupabaseAuth } from "./registered-account.middleware";
import { projectInput, projectUpdateInput, projectStatusLabels } from "./project-schemas";
import { serviceCatalog } from "./service-catalog";

export const submitProject = createServerFn({ method: "POST" }).middleware([requireRegisteredSupabaseAuth]).inputValidator((input: unknown) => projectInput.parse(input)).handler(async ({ data, context }) => {
  const result = await context.supabase.from("client_projects").insert({ ...data, user_id: context.userId }).select("id").single();
  if (result.error || !result.data) throw new Error("Your project could not be submitted. Please try again.");
  let notificationEmail: "sent" | "suppressed" | "failed" = "failed";
  try {
    const { sendTemplateEmail } = await import("./email-templates/send-email");
    const notification = await sendTemplateEmail("new-project", "mucheramodani@outlook.com", {
      idempotencyKey: `new-project:${result.data.id}`,
      replyTo: data.contact_email,
      templateData: {
        title: data.title, name: data.contact_name, contactEmail: data.contact_email,
        serviceName: serviceCatalog.find(service => service.slug === data.service_slug)?.name ?? data.service_slug,
        reference: result.data.id.slice(0, 8),
        projectUrl: `https://muchera.co.ke/projects/${result.data.id}`,
      },
    });
    notificationEmail = notification.sent ? "sent" : "suppressed";
    if (!notification.sent) console.warn("New project notification was suppressed by the email provider.");
    else console.info("New project notification email sent to mucheramodani@outlook.com.");
  } catch (error) {
    // The project is safely saved; log the provider/configuration error for diagnosis.
    console.error("Project saved, but studio notification email failed:", error);
  }
  return { ...result.data, notificationEmail };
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