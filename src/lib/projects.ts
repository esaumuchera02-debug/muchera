import { z } from "zod";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { deliveryFileSchema, projectStatuses, projectStatusLabels } from "./project-schemas";
export { projectInput, projectBaseInput, projectUpdateInput, projectDraftKey, projectStatuses, projectStatusLabels, deliveryFileSchema, kenyanPhoneSchema } from "./project-schemas";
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
    let query = supabase.from("client_projects").select("id,user_id,title,service_slug,status,created_at,updated_at,contact_name,contact_email,payment_preference,progress_note,payment_stage,delivery_files").order("updated_at", { ascending: false }).limit(100);
    if (!studio) query = query.eq("user_id", auth.user.id);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },
  refetchInterval: 45000,
  refetchIntervalInBackground: false,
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
  refetchInterval: 45000,
  refetchIntervalInBackground: false,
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