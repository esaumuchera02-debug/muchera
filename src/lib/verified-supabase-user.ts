import type { User } from "@supabase/supabase-js";

/**
 * Accept only a live Supabase user whose email is confirmed.
 * For OAuth identities, also require the provider's trusted identity_data
 * to explicitly assert email_verified=true for the same email address.
 */
export function isVerifiedSupabaseUser(user: User | null | undefined): boolean {
  if (!user || user.is_anonymous || !user.email || !user.email_confirmed_at) return false;

  const provider = user.app_metadata?.provider;
  if (provider === "email") return true;
  if (typeof provider !== "string" || provider.length === 0) return false;

  const normalizedEmail = user.email.trim().toLowerCase();
  return (user.identities ?? []).some(identity => {
    const identityEmail = identity.identity_data?.["email"];
    return identity.provider === provider
      && identity.identity_data?.["email_verified"] === true
      && typeof identityEmail === "string"
      && identityEmail.trim().toLowerCase() === normalizedEmail;
  });
}
