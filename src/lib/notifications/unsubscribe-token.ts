import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * A signed link value so an email's "stop these emails" link works without signing in,
 * but cannot be forged for someone else's account. Format: "<userId>.<signature>".
 */
export function signUnsubscribe(userId: string, secret: string): string {
  const sig = createHmac("sha256", secret)
    .update(`unsubscribe:${userId}`)
    .digest("base64url");
  return `${userId}.${sig}`;
}

export function verifyUnsubscribe(
  token: string,
  secret: string,
): string | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0 || !secret) return null;
  const userId = token.slice(0, dot);
  const expected = signUnsubscribe(userId, secret);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return userId;
}
