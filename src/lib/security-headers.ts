/** Headers added to every page. Kept in one small file so a test can check them. */

export function contentSecurityPolicy(supabaseUrl: string | undefined) {
  // The browser talks to Supabase for sign-in and live updates (https and websocket).
  const supabase = supabaseUrl
    ? [supabaseUrl, supabaseUrl.replace(/^http/, "ws")]
    : [];
  return [
    "default-src 'self'",
    // Next.js adds small inline scripts and styles to every page.
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${["'self'", ...supabase].join(" ")}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function securityHeaders(
  supabaseUrl: string | undefined,
  production: boolean,
) {
  const headers = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=()",
    },
  ];
  // Report-only: the browser logs anything the policy would block, but blocks nothing, so a
  // missed source can never break sign-in. Switch the key to "Content-Security-Policy" once
  // the browser console stays clean while you use every page.
  if (production) {
    headers.push({
      key: "Content-Security-Policy-Report-Only",
      value: contentSecurityPolicy(supabaseUrl),
    });
  }
  return headers;
}
