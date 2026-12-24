import { describe, expect, it } from "vitest";
import type { User } from "@supabase/supabase-js";
import { isRegisteredClientAccount } from "@/lib/registered-account";

const account = {
  id: "141d14ee-aa83-4ed5-826e-2e767be8d6e0",
  is_anonymous: false,
  email: "client@example.com",
  email_confirmed_at: "2026-12-24T08:00:00Z",
} as User;

describe("private client submission access", () => {
  it("allows registered accounts with a confirmed email", () => {
    expect(isRegisteredClientAccount(account)).toBe(true);
  });
  it("rejects anonymous sessions even with an email", () => {
    expect(isRegisteredClientAccount({ ...account, is_anonymous: true })).toBe(false);
  });
  it("rejects unconfirmed accounts", () => {
    const { email_confirmed_at: _confirmedAt, ...unconfirmed } = account;
    expect(isRegisteredClientAccount(unconfirmed)).toBe(false);
  });
  it("rejects missing and blank email addresses", () => {
    const { email: _email, ...withoutEmail } = account;
    expect(isRegisteredClientAccount(withoutEmail)).toBe(false);
    expect(isRegisteredClientAccount({ ...account, email: "  " })).toBe(false);
  });
  it("rejects absent identities and unspecified anonymous status", () => {
    expect(isRegisteredClientAccount(null)).toBe(false);
    expect(isRegisteredClientAccount({ ...account, id: "" })).toBe(false);
    const { is_anonymous: _anonymous, ...unspecified } = account;
    expect(isRegisteredClientAccount(unspecified)).toBe(false);
  });
});