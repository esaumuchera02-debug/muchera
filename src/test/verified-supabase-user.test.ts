import { describe, expect, it } from "vitest";
import type { User } from "@supabase/supabase-js";
import { isVerifiedSupabaseUser } from "@/lib/verified-supabase-user";

function user(overrides: Record<string, unknown> = {}) {
  return {
    id: "user-1",
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    aud: "authenticated",
    created_at: "2026-01-01T00:00:00.000Z",
    email: "owner@example.com",
    email_confirmed_at: "2026-01-01T00:00:00.000Z",
    identities: [],
    ...overrides,
  } as unknown as User;
}

describe("verified Supabase user gate", () => {
  it("accepts a confirmed email/password account", () => {
    expect(isVerifiedSupabaseUser(user())).toBe(true);
  });

  it("rejects an unconfirmed email/password account", () => {
    expect(isVerifiedSupabaseUser(user({ email_confirmed_at: null }))).toBe(false);
  });

  it("rejects an OAuth identity that has no provider email_verified claim", () => {
    expect(isVerifiedSupabaseUser(user({
      app_metadata: { provider: "azure", providers: ["azure"] },
      identities: [{ provider: "azure", identity_data: { email: "owner@example.com" } }],
    }))).toBe(false);
  });

  it("rejects an OAuth identity whose email_verified claim is false", () => {
    expect(isVerifiedSupabaseUser(user({
      app_metadata: { provider: "azure", providers: ["azure"] },
      identities: [{ provider: "azure", identity_data: { email: "owner@example.com", email_verified: false } }],
    }))).toBe(false);
  });

  it("accepts an OAuth identity only when the provider verifies the same email", () => {
    expect(isVerifiedSupabaseUser(user({
      app_metadata: { provider: "azure", providers: ["azure"] },
      identities: [{ provider: "azure", identity_data: { email: "owner@example.com", email_verified: true } }],
    }))).toBe(true);
  });

  it("rejects an OAuth verified claim for a different email", () => {
    expect(isVerifiedSupabaseUser(user({
      app_metadata: { provider: "azure", providers: ["azure"] },
      identities: [{ provider: "azure", identity_data: { email: "attacker@example.com", email_verified: true } }],
    }))).toBe(false);
  });

  it("rejects unknown providers and anonymous users", () => {
    expect(isVerifiedSupabaseUser(user({ app_metadata: { provider: "custom" } }))).toBe(false);
    expect(isVerifiedSupabaseUser(user({ is_anonymous: true }))).toBe(false);
    expect(isVerifiedSupabaseUser(null)).toBe(false);
  });
});
