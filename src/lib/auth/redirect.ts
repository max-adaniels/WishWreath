/**
 * Accepts only same-site paths for ?next= values, so a crafted link cannot send
 * someone to another website after they sign in.
 */
export function safeNext(
  raw: string | null | undefined,
  fallback = "/circles",
): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  if (raw.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback;
  return raw;
}
