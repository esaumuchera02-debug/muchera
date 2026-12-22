import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

/**
 * Resolves an optional signed-in customer for guest-capable checkout.
 * A supplied session must be valid and its email must be confirmed before
 * the order is linked to an account. Guest checkout remains supported.
 */
export const optionalVerifiedSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const request = getRequest();
    const authorization = request?.headers.get("authorization");
    if (!authorization) return next({ context: { userId: null as string | null } });
    if (!authorization.startsWith("Bearer ")) {
      throw new Error("Unauthorized: Only Bearer tokens are supported.");
    }

    const token = authorization.slice("Bearer ".length).trim();
    if (!token || token.split(".").length !== 3) {
      throw new Error("Unauthorized: Invalid session token.");
    }

    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Supabase authentication is not configured.");

    const supabase = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) throw new Error("Unauthorized: Session could not be verified.");
    if (!data.user.email_confirmed_at && !data.user.confirmed_at) {
      throw new Error("Verify your email address before linking an order to your account.");
    }

    return next({ context: { userId: data.user.id as string | null } });
  },
);
