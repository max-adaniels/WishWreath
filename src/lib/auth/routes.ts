const PUBLIC_EXACT = new Set([
  "/",
  "/login",
  "/signup",
  "/verify-email",
  "/forgot-password",
  "/offline",
  "/privacy",
  "/terms",
]);
const PUBLIC_PREFIXES = ["/auth/", "/join/"];

/** Pages a signed-out visitor may open. Everything else needs a session. */
export function isPublicPath(path: string): boolean {
  return (
    PUBLIC_EXACT.has(path) || PUBLIC_PREFIXES.some((p) => path.startsWith(p))
  );
}

/** Pages that make no sense once signed in; those users go to their Circles. */
const GUEST_ONLY = new Set(["/", "/login", "/signup", "/forgot-password"]);
export function isGuestOnlyPath(path: string): boolean {
  return GUEST_ONLY.has(path);
}
