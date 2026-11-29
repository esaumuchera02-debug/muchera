import { z } from "zod";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { serviceCatalog } from "./service-catalog";

export const projectStatuses = ["submitted", "reviewing", "in_progress", "client_review", "delivered"] as const;
export const projectStatusLabels: Record<typeof projectStatuses[number], string> = { submitted: "Submitted", reviewing: "Brief review", in_progress: "In progress", client_review: "Client review", delivered: "Delivered" };
export const projectDraftKey = "muchera-project-draft";
export const projectInput = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(15).max(6000),
  service_slug: z.string().refine(slug => serviceCatalog.some(s => s.slug === slug && s.slug !== "phone-accessories"), "Choose a studio service"),
  contact_name: z.string().trim().min(2).max(120),
  contact_email: z.string().trim().email().max(254),
});
export const deliveryFileSchema = z.object({ path: z.string().min(1).max(300).regex(/^[a-f0-9-]+\/[a-f0-9-]+\.[a-z0-9]+$/), name: z.string().min(1).max(180) });
export const projectUpdateInput = z.object({ id: z.string().uuid(), status: z.enum(projectStatuses), progress_note: z.string().trim().max(3000), delivery_files: z.array(deliveryFileSchema).max(10) }).superRefine((value, ctx) => {
  if (value.delivery_files.some(file => !file.path.startsWith(`${value.id}/`))) ctx.addIssue({ code: "custom", message: "Delivery files must belong to this project" });
  if (value.status === "delivered" && value.delivery_files.length === 0 && value.progress_note.length < 3) ctx.addIssue({ code: "custom", message: "Add delivery files or a delivery confirmation" });
});
export function deliveryFiles(value: unknown) {
  const parsed = z.array(deliveryFileSchema).max(10).safeParse(value);
  return parsed.success ? parsed.data : [];
}
export function statusLabel(value: string) {
  const parsed = z.enum(projectStatuses).safeParse(value);
  return parsed.success ? projectStatusLabels[parsed.data] : "Awaiting studio update";
}
export const projectsQuery = (studio = false) => queryOptions({
  queryKey: ["projects", studio ? "studio" : "client"],
  queryFn: async () => {
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) throw new Error("Please sign in again.");
    let query = supabase.from("client_projects").select("id,title,service_slug,status,created_at,updated_at,contact_name").order("created_at", { ascending: false }).limit(100);
    if (!studio) query = query.eq("user_id", auth.user.id);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },
});
export const projectQuery = (id: string) => queryOptions({
  queryKey: ["project", id],
  queryFn: async () => {
    const validId = z.string().uuid().parse(id);
    const { data, error } = await supabase.from("client_projects").select("*").eq("id", validId).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Project not found or not available to this account.");
    const { data: updates, error: updateError } = await supabase.from("project_updates").select("id,status,note,created_at").eq("project_id", validId).order("created_at", { ascending: false }).limit(100);
    if (updateError) throw updateError;
    return { ...data, updates: updates ?? [] };
  },
});
export const studioAccessQuery = queryOptions({ queryKey: ["studio-access"], queryFn: async () => {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  const result = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
  if (result.error) throw result.error;
  return result.data === true;
} });
export async function downloadDelivery(path: string, name: string) {
  deliveryFileSchema.parse({ path, name });
  const { data, error } = await supabase.storage.from("project-deliveries").download(path);
  if (error || !data) throw new Error("The file could not be downloaded. Please try again.");
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}