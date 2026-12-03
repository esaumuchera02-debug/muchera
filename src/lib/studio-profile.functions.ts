import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { studioProfileDefaults, studioProfileSchema } from "./studio-profile-schema";

export const getStudioProfile = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const supabasePublic = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const result = await supabasePublic.from("studio_profile").select("email,phone,whatsapp_number,location,hours,delivery_zones").eq("id", 1).maybeSingle();
  if (result.error) throw new Error("Studio details are temporarily unavailable.");
  if (!result.data) return studioProfileDefaults;
  const parsed = studioProfileSchema.safeParse(result.data);
  return parsed.success ? parsed.data : { ...studioProfileDefaults, email: result.data.email, phone: result.data.phone, whatsapp_number: result.data.whatsapp_number, location: result.data.location };
});

export const updateStudioProfile = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => studioProfileSchema.parse(input)).handler(async ({ data, context }) => {
  const access = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (access.error || !access.data) throw new Error("Only the studio can edit these details.");
  const result = await context.supabase.from("studio_profile").update(data).eq("id", 1).select("id").single();
  if (result.error || !result.data) throw new Error("Studio details could not be saved.");
  return { saved: true };
});
