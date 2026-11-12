import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

const get = (headers: { key: string; value: string }[], key: string) =>
  headers.find((h) => h.key === key)?.value;

describe("security headers", () => {
  it("always stops framing, sniffing and unneeded device access", () => {
    const h = securityHeaders("https://x.supabase.co", false);
    expect(get(h, "X-Frame-Options")).toBe("DENY");
    expect(get(h, "X-Content-Type-Options")).toBe("nosniff");
    expect(get(h, "Permissions-Policy")).toContain("camera=()");
    expect(get(h, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("adds the report-only policy in production only", () => {
    expect(
      get(
        securityHeaders("https://x.supabase.co", true),
        "Content-Security-Policy-Report-Only",
      ),
    ).toBeTruthy();
    expect(
      get(
        securityHeaders("https://x.supabase.co", false),
        "Content-Security-Policy-Report-Only",
      ),
    ).toBeUndefined();
  });

  it("lets the page talk to your Supabase project, over https and websocket, and nothing else", () => {
    const csp = contentSecurityPolicy("https://x.supabase.co");
    expect(csp).toContain(
      "connect-src 'self' https://x.supabase.co wss://x.supabase.co",
    );
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("*");
  });

  it("still produces a policy when the Supabase address is missing", () => {
    expect(contentSecurityPolicy(undefined)).toContain("connect-src 'self'");
  });
});
