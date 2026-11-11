const PUBLIC_EXACT = new Set([
  "/",
  "/login",
  "/signup",
  "/verify-email",
  "/forgot-password",
  "/offline",
  // The offline helper script and the app icons are fetched by the browser before anyone signs in.
  "/sw.js",
  "/icon",
  "/apple-icon",
  "/privacy",
  "/terms",
  // Opened from an email without signing in; protected by a signed token.
  "/unsubscribe",
]);
// /api/cron/ is called by Vercel's scheduler, which has no session; the route checks CRON_SECRET.
const PUBLIC_PREFIXES = ["/auth/", "/join/", "/api/cron/"];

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
