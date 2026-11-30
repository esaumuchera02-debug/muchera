import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { projectInput, projectUpdateInput } from "./project-schemas";

export const submitProject = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => projectInput.parse(input)).handler(async ({ data, context }) => {
  const result = await context.supabase.from("client_projects").insert({ ...data, user_id: context.userId }).select("id").single();
  if (result.error || !result.data) throw new Error("Your project could not be submitted. Please try again.");
  return result.data;
});
export const updateProject = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => projectUpdateInput.parse(input)).handler(async ({ data, context }) => {
  const access = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (access.error || !access.data) throw new Error("Only the studio can update project progress.");
  const { id, ...patch } = data;
  const result = await context.supabase.from("client_projects").update(patch).eq("id", id).select("id").single();
  if (result.error || !result.data) throw new Error("The project update could not be saved.");
  return result.data;
});