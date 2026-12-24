import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const createInput = z.object({
  projectId: z.string().uuid(),
  filePath: z.string().min(1).max(300),
  fileName: z.string().trim().min(1).max(180),
  version: z.number().int().positive().max(1000),
}).superRefine((value, ctx) => {
  if (!value.filePath.startsWith(`${value.projectId}/`) || !/^[a-f0-9-]+\/[a-f0-9-]+\.(pdf|jpg|png|webp)$/i.test(value.filePath)) {
    ctx.addIssue({ code: "custom", path: ["filePath"], message: "Invalid project artwork file path." });
  }
});
const responseInput = z.object({
  id: z.string().uuid(),
  status: z.enum(["approved", "changes_requested"]),
  comment: z.string().trim().max(2000).default(""),
});
export const createArtworkReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createInput.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || role.data !== true) throw new Error("Only the studio can share artwork for approval.");
    const project = await context.supabase.from("client_projects").select("id,title,contact_name,contact_email,status").eq("id", data.projectId).maybeSingle();
    if (project.error || !project.data) throw new Error("Project not found.");
    if (project.data.status !== "in_progress") throw new Error("Confirm the agreed payment and move this project to In progress before sharing a proof.");
    const result = await (context.supabase as any).from("project_artwork_reviews").insert({
      project_id: data.projectId, version: data.version, file_path: data.filePath,
      file_name: data.fileName, created_by: context.userId,
    }).select("id,version,status").single();
    if (result.error || !result.data) throw new Error("Artwork could not be added. Refresh and try again.");
    try {
      const { sendTemplateEmail } = await import("./email-templates/send-email");
      await sendTemplateEmail("project-update", project.data.contact_email, {
        idempotencyKey: "artwork-review:" + result.data.id,
        templateData: {
          name: project.data.contact_name || "there",
          title: project.data.title,
          reference: project.data.id.slice(0, 8),
          status: "Artwork proof ready for review",
          note: "Proof version " + result.data.version + " (" + data.fileName + ") is ready. Sign in to your Muchera Client Portal to preview it, approve it or request changes.",
          updatedAt: new Date().toLocaleString("en-KE", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" }) + " EAT",
          projectUrl: "https://muchera.co.ke/projects/" + project.data.id,
        },
      });
    } catch (emailError) {
      console.error("[Artwork review email] Proof was saved but email notification failed:", { errorType: emailError instanceof Error ? emailError.name : "unknown" });
    }
    return result.data;
  });
export const respondToArtworkReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => responseInput.parse(input))
  .handler(async ({ data, context }) => {
    const result = await (context.supabase as any).rpc("respond_to_project_artwork", {
      p_review_id: data.id, p_status: data.status, p_comment: data.comment,
    });
    if (result.error) throw new Error("Your artwork response could not be recorded. It may already have been answered.");
    return { success: true };
  });
