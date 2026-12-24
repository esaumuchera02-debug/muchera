import type { User } from "@supabase/supabase-js";

/** Matches the live-account requirement for private client submissions. */
export function isRegisteredClientAccount(user: User | null | undefined): user is User {
  return !!user?.id && user.is_anonymous === false
    && !!user.email?.trim() && !!user.email_confirmed_at;
}