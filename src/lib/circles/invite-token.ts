import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";

/** A fresh unguessable invite token: 32 random bytes (256 bits), URL-safe. */
export function generateInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

/** A random 8-digit join code, with leading zeros kept ("00417293"). Uses a secure source. */
export function generateJoinCode(): string {
  return String(randomInt(0, 100_000_000)).padStart(8, "0");
}

/** The database stores only this hash; join_circle() hashes the same way (SHA-256, hex). */
export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
