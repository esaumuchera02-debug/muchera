import { describe, expect, it } from "vitest";
import { generateOrderAccessToken, hashOrderAccessToken, verifyOrderAccessToken } from "@/lib/print-order-access";

describe("guest print order access token", () => {
  it("generates an unpredictable UUID token and stores only its hash", async () => {
    const token = generateOrderAccessToken();
    const hash = await hashOrderAccessToken(token);
    expect(token).toMatch(/^[0-9a-f-]{36}$/i);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(await verifyOrderAccessToken(token, hash)).toBe(true);
  });

  it("rejects a different token and malformed hashes", async () => {
    const token = generateOrderAccessToken();
    const hash = await hashOrderAccessToken(token);
    expect(await verifyOrderAccessToken(generateOrderAccessToken(), hash)).toBe(false);
    expect(await verifyOrderAccessToken(token, "not-a-hash")).toBe(false);
  });
});
