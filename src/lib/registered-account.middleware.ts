import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isRegisteredClientAccount } from "./registered-account";

/** Reject anonymous sessions and accounts without a confirmed email. */
export const requireRegisteredSupabaseAuth = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const authorization = getRequest()?.headers.get("authorization");
    const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) throw new Error("Please sign in with a verified account to continue.");

    const { data, error } = await context.supabase.auth.getUser(token);
    const user = data?.user;
    if (error || !isRegisteredClientAccount(user)) {
      throw new Error("A registered account with a verified email is required for this action. Please sign in or verify your email.");
    }

    return next({ context: { ...context, registeredUser: user } });
  });
