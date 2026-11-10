import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** A fresh unguessable invite token: 32 random bytes (256 bits), URL-safe. */
export function generateInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

/** The database stores only this hash; join_circle() hashes the same way (SHA-256, hex). */
export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
