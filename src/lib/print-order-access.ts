const TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function generateOrderAccessToken(): string {
  return crypto.randomUUID();
}

export async function hashOrderAccessToken(token: string): Promise<string> {
  if (!TOKEN_PATTERN.test(token)) throw new Error("Invalid order access token.");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function verifyOrderAccessToken(token: string, expectedHash: string): Promise<boolean> {
  if (!TOKEN_PATTERN.test(token) || !/^[0-9a-f]{64}$/i.test(expectedHash)) return false;
  const actualHash = await hashOrderAccessToken(token);
  let difference = 0;
  for (let index = 0; index < actualHash.length; index += 1) {
    difference |= actualHash.charCodeAt(index) ^ expectedHash.toLowerCase().charCodeAt(index);
  }
  return difference === 0;
}
