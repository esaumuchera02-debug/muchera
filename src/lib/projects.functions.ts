import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireRegisteredSupabaseAuth } from "./registered-account.middleware";
import { projectInput, projectUpdateInput, projectStatusLabels } from "./project-schemas";
import { serviceCatalog } from "./service-catalog";


function getStudioNotificationEmail() {
  return process.env["ADMIN_NOTIFICATION_EMAIL"]?.trim() || "mucheramodani@outlook.com";
}

export const sendProjectMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const value = input as { projectId?: unknown; body?: unknown; replyToMessageId?: unknown; fileId?: unknown };
    if (typeof value?.projectId !== "string" || !/^[0-9a-f-]{36}$/i.test(value.projectId)) throw new Error("Invalid project.");
    if (typeof value?.body !== "string" || value.body.trim().length < 1 || value.body.trim().length > 5000) throw new Error("Write a message of up to 5,000 characters.");
    if (value.replyToMessageId !== undefined && (typeof value.replyToMessageId !== "string" || !/^[0-9a-f-]{36}$/i.test(value.replyToMessageId))) throw new Error("Invalid message reply.");
    if (value.fileId !== undefined && (typeof value.fileId !== "string" || !/^[0-9a-f-]{36}$/i.test(value.fileId))) throw new Error("Invalid attachment.");
    if (value.fileId && value.replyToMessageId) throw new Error("An attachment message cannot also be a reply.");
    return { projectId: value.projectId, body: value.body.trim(), replyToMessageId: value.replyToMessageId as string | undefined, fileId: value.fileId as string | undefined };
  })
  .handler(async ({ data, context }) => {
    let metadata: Record<string, unknown> = {};
    if (data.replyToMessageId) {
      const { data: original, error: originalError } = await (context.supabase as any)
        .from("project_messages")
        .select("id,project_id,sender_id,body,created_at")
        .eq("id", data.replyToMessageId)
        .eq("project_id", data.projectId)
        .maybeSingle();
      if (originalError || !original) throw new Error("The message you are replying to is no longer available in this project.");
      metadata = { reply_to: { message_id: original.id, sender_id: original.sender_id, body: original.body, created_at: original.created_at } };
    }
    let messageKind: "text" | "file" = "text";
    if (data.fileId) {
      const { data: file, error: fileError } = await (context.supabase as any)
        .from("project_files")
        .select("id,file_name,mime_type,size_bytes,storage_path,uploaded_by")
        .eq("id", data.fileId)
        .eq("project_id", data.projectId)
        .maybeSingle();
      if (fileError || !file || file.uploaded_by !== context.userId || typeof file.storage_path !== "string" || !file.storage_path.startsWith(`${data.projectId}/`)) {
        throw new Error("The uploaded attachment could not be verified for this project.");
      }
      messageKind = "file";
      metadata = { file_id: file.id, file_name: file.file_name, mime_type: file.mime_type, size_bytes: file.size_bytes };
    }
    if (data.fileId) {
      // File messages must use the narrowly-scoped SECURITY DEFINER RPC:
      // the direct client INSERT policy intentionally permits text messages only.
      const { data: rpcResult, error: rpcError } = await context.supabase.rpc("send_project_file_message", {
        p_project_id: data.projectId,
        p_file_id: data.fileId,
        p_body: data.body,
      });
      const message = Array.isArray(rpcResult) ? rpcResult[0] : rpcResult;
      if (rpcError || !message) {
        console.error("[Muchera Connect] Secure file message creation failed:", {
          code: rpcError?.code ?? "NO_ROW",
          message: rpcError?.message ?? "No message returned",
        });
        throw new Error("The voice note uploaded, but its chat message could not be saved. Please try again.");
      }
      return message;
    }

    const { data: message, error } = await (context.supabase as any)
      .from("project_messages")
      .insert({ project_id: data.projectId, sender_id: context.userId, body: data.body, kind: messageKind, ...(Object.keys(metadata).length ? { metadata } : {}) })
      .select("id,project_id,sender_id,body,created_at,kind,metadata")
      .single();
    if (error || !message) throw new Error("Message not sent. Check your connection and try again.");
    return message;
  });

export const notifyProjectMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const value = input as { messageId?: unknown };
    if (typeof value?.messageId !== "string" || !/^[0-9a-f-]{36}$/i.test(value.messageId)) throw new Error("Invalid message.");
    return { messageId: value.messageId };
  })
  .handler(async ({ data, context }) => {
    const { data: message, error: messageError } = await (context.supabase as any)
      .from("project_messages")
      .select("id,project_id,sender_id,body,created_at")
      .eq("id", data.messageId)
      .single();
    if (messageError || !message || message.sender_id !== context.userId) return { notificationEmail: "skipped" as const };

    const { data: project, error: projectError } = await (context.supabase as any)
      .from("client_projects")
      .select("id,title,contact_name,contact_email,user_id")
      .eq("id", message.project_id)
      .single();
    if (projectError || !project) return { notificationEmail: "failed" as const };

    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error) return { notificationEmail: "failed" as const };
    const isStudioSender = !!role.data;
    if (isStudioSender) {
      const preference = await (context.supabase as any).rpc("project_message_email_enabled", { p_user_id: project.user_id });
      if (preference.error) return { notificationEmail: "failed" as const };
      if (preference.data === false) return { notificationEmail: "skipped" as const };
    }
    const recipient = isStudioSender ? project.contact_email : getStudioNotificationEmail();
    if (!recipient) return { notificationEmail: "skipped" as const };

    try {
      const { sendTemplateEmail } = await import("./email-templates/send-email");
      const sent = await sendTemplateEmail("project-message", recipient, {
        idempotencyKey: "project-message:" + message.id,
        replyTo: isStudioSender ? undefined : project.contact_email,
        ...(isStudioSender ? { unsubscribeUserId: project.user_id } : {}),
        templateData: {
          name: isStudioSender ? project.contact_name : "Muchera studio",
          title: project.title,
          reference: project.id.slice(0, 8),
          senderName: isStudioSender ? "Muchera studio" : project.contact_name,
          updatedAt: new Date(message.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT",
          projectUrl: isStudioSender ? "https://muchera.co.ke/projects/" + project.id : "https://muchera.co.ke/admin?tab=messages",
          isMessageNotification: true,
        },
      });
      return { notificationEmail: sent.sent ? "sent" as const : "suppressed" as const };
    } catch (error) {
      console.error("[Muchera Connect] Message saved, but email notification failed:", { errorType: error instanceof Error ? error.name : "unknown" });
      return { notificationEmail: "failed" as const };
    }
  });

export const submitProject = createServerFn({ method: "POST" }).middleware([requireRegisteredSupabaseAuth]).inputValidator((input: unknown) => projectInput.parse(input)).handler(async ({ data, context }) => {
  const result = await context.supabase.from("client_projects").insert({ ...data, user_id: context.userId }).select("id").single();
  if (result.error || !result.data) {
    const databaseMessage = result.error?.message ?? "";
    console.error("[Project submission] Database rejected the brief:", {
      code: result.error?.code ?? "unknown",
      reason: /Unknown studio service/i.test(databaseMessage)
        ? "unknown_service"
        : /Creative payment preferences apply/i.test(databaseMessage)
          ? "invalid_payment_preference"
          : /payment_preference_check/i.test(databaseMessage)
            ? "unsupported_payment_preference"
            : "other",
    });
    if (/Unknown studio service/i.test(databaseMessage)) {
      throw new Error("This service is not yet enabled for project submissions. Please refresh the page and try again. If it continues, contact the studio.");
    }
    if (/Creative payment preferences apply/i.test(databaseMessage)) {
      throw new Error("That payment preference is not available for this service. Choose another option or leave it on “Discuss with the studio”.");
    }
    if (/payment_preference_check/i.test(databaseMessage)) {
      throw new Error("That payment option is not supported yet. Please choose another payment preference or leave it on “Discuss with the studio”.");
    }
    throw new Error("We couldn't save your brief. Your details are still here — please try again. If the problem continues, contact the studio.");
  }
  let notificationEmail: "sent" | "suppressed" | "failed" = "failed";
  try {
    const studioEmail = getStudioNotificationEmail();
    if (!studioEmail) {
      console.warn("Project saved, but studio notification recipient is not configured.");
      return { ...result.data, notificationEmail: "failed" as const };
    }
    const { sendTemplateEmail } = await import("./email-templates/send-email");
    const notification = await sendTemplateEmail("new-project", studioEmail, {
      idempotencyKey: `new-project:${result.data.id}`,
      replyTo: data.contact_email,
      templateData: {
        title: data.title, name: data.contact_name, contactEmail: data.contact_email,
        serviceName: serviceCatalog.find(service => service.slug === data.service_slug)?.name ?? data.service_slug,
        reference: result.data.id.slice(0, 8),
        projectUrl: "https://muchera.co.ke/admin?tab=projects",
      },
    });
    notificationEmail = notification.sent ? "sent" : "suppressed";
    if (!notification.sent) console.warn("New project notification was suppressed by the email provider.");
  } catch (error) {
    // The project is safely saved; log the provider/configuration error for diagnosis.
    console.error("Project saved, but studio notification email failed:", { errorType: error instanceof Error ? error.name : "unknown" });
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