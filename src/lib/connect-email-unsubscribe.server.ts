import { createHmac, timingSafeEqual } from "node:crypto";
const TTL = 180 * 24 * 60 * 60;
function secret() { const value = process.env["CONNECT_EMAIL_UNSUBSCRIBE_SECRET"]; if (!value || value.length < 32) throw new Error("CONNECT_EMAIL_UNSUBSCRIBE_SECRET must contain at least 32 characters."); return value; }
export function createConnectEmailUnsubscribeToken(userId: string) { if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new Error("Invalid unsubscribe recipient."); const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Math.floor(Date.now()/1000)+TTL, purpose: "connect-email-unsubscribe" })).toString("base64url"); const sig = createHmac("sha256", secret()).update(payload).digest("base64url"); return payload+"."+sig; }
export function verifyConnectEmailUnsubscribeToken(token: string) {
  if (token.length > 2048) return null;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined || !/^[A-Za-z0-9_-]+$/.test(payload) || !/^[A-Za-z0-9_-]+$/.test(sig)) return null;
  try {
    const payloadBytes = Buffer.from(payload, "base64url");
    const actual = Buffer.from(sig, "base64url");
    // Reject alternate base64url encodings with non-zero unused trailing bits.
    // Without canonicalization, changing the last character can decode to the same bytes.
    if (payloadBytes.toString("base64url") !== payload || actual.toString("base64url") !== sig) return null;
    const expected = Buffer.from(createHmac("sha256", secret()).update(payload).digest("base64url"), "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const data = JSON.parse(payloadBytes.toString("utf8")) as { sub?: unknown; exp?: unknown; purpose?: unknown };
    if (data.purpose !== "connect-email-unsubscribe" || typeof data.sub !== "string" || !/^[0-9a-f-]{36}$/i.test(data.sub) || typeof data.exp !== "number" || data.exp <= Math.floor(Date.now() / 1000)) return null;
    return { userId: data.sub };
  } catch {
    return null;
  }
}
