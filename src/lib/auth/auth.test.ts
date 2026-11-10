import { describe, expect, it, vi } from "vitest";
import { countInRange, isPasswordPwned, sha1Hex } from "./pwned";
import { safeNext } from "./redirect";
import { isGuestOnlyPath, isPublicPath } from "./routes";
import {
  fieldErrors,
  resetSchema,
  signInSchema,
  signUpSchema,
} from "./validation";

describe("safeNext", () => {
  it("keeps same-site paths, including query strings", () => {
    expect(safeNext("/circles")).toBe("/circles");
    expect(safeNext("/join/abc?x=1")).toBe("/join/abc?x=1");
  });

  it.each([
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "javascript:alert(1)",
    "evil",
    "/ok\nHeader: x",
    "",
  ])("falls back for %j", (value) => {
    expect(safeNext(value)).toBe("/circles");
  });

  it("falls back for null and undefined, and honours a custom fallback", () => {
    expect(safeNext(null)).toBe("/circles");
    expect(safeNext(undefined, "/")).toBe("/");
  });
});

describe("route rules", () => {
  it.each([
    "/",
    "/login",
    "/signup",
    "/verify-email",
    "/forgot-password",
    "/join/abc",
    "/auth/confirm",
  ])("%s is open to visitors", (p) => expect(isPublicPath(p)).toBe(true));

  it.each([
    "/circles",
    "/circles/123",
    "/account",
    "/reset-password",
    "/join",
    "/authority",
  ])("%s needs a session", (p) => expect(isPublicPath(p)).toBe(false));

  it("sends signed-in users away from guest-only pages", () => {
    for (const p of ["/", "/login", "/signup", "/forgot-password"]) {
      expect(isGuestOnlyPath(p)).toBe(true);
    }
    expect(isGuestOnlyPath("/verify-email")).toBe(false);
    expect(isGuestOnlyPath("/circles")).toBe(false);
  });
});

describe("validation", () => {
  it("normalises the email and trims the name", () => {
    const r = signUpSchema.parse({
      name: "  Sam  ",
      email: "  Sam@Example.COM ",
      password: "12345678",
      confirm: "12345678",
    });
    expect(r).toEqual({
      name: "Sam",
      email: "sam@example.com",
      password: "12345678",
      confirm: "12345678",
    });
  });

  it("requires 8+ characters and caps at 72", () => {
    expect(
      signUpSchema.safeParse({
        name: "a",
        email: "a@b.co",
        password: "1234567",
        confirm: "1234567",
      }).success,
    ).toBe(false);
    expect(
      signUpSchema.safeParse({
        name: "a",
        email: "a@b.co",
        password: "x".repeat(8),
        confirm: "x".repeat(8),
      }).success,
    ).toBe(true);
    expect(
      signUpSchema.safeParse({
        name: "a",
        email: "a@b.co",
        password: "x".repeat(73),
        confirm: "x".repeat(73),
      }).success,
    ).toBe(false);
  });

  it("rejects bad emails and empty or long names", () => {
    const base = { password: "12345678", confirm: "12345678" };
    expect(
      signUpSchema.safeParse({ ...base, name: "a", email: "nope" }).success,
    ).toBe(false);
    expect(
      signUpSchema.safeParse({ ...base, name: "  ", email: "a@b.co" }).success,
    ).toBe(false);
    expect(
      signUpSchema.safeParse({ ...base, name: "x".repeat(51), email: "a@b.co" })
        .success,
    ).toBe(false);
  });

  it("sign-up requires the confirm password to match", () => {
    const base = {
      name: "Sam",
      email: "sam@example.com",
      password: "12345678",
    };
    expect(
      signUpSchema.safeParse({ ...base, confirm: "12345678" }).success,
    ).toBe(true);

    const mismatch = signUpSchema.safeParse({ ...base, confirm: "12345679" });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(fieldErrors(mismatch.error)).toEqual({
        confirm: "The passwords do not match",
      });
    }

    expect(signUpSchema.safeParse(base).success).toBe(false); // confirm missing
  });

  it("reports one message per field", () => {
    const r = signUpSchema.safeParse({
      name: "",
      email: "x",
      password: "1",
      confirm: "1",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(Object.keys(fieldErrors(r.error)).sort()).toEqual([
        "email",
        "name",
        "password",
      ]);
    }
  });

  it("sign-in only needs a non-empty password (the rules apply when choosing one)", () => {
    expect(
      signInSchema.safeParse({ email: "a@b.co", password: "x" }).success,
    ).toBe(true);
    expect(
      signInSchema.safeParse({ email: "a@b.co", password: "" }).success,
    ).toBe(false);
  });

  it("reset requires matching passwords", () => {
    expect(
      resetSchema.safeParse({ password: "12345678", confirm: "12345678" })
        .success,
    ).toBe(true);
    const r = resetSchema.safeParse({
      password: "12345678",
      confirm: "87654321",
    });
    expect(r.success).toBe(false);
    if (!r.success)
      expect(fieldErrors(r.error).confirm).toMatch(/do not match/);
  });
});

describe("breached password check", () => {
  it("computes the published SHA-1 for 'password'", async () => {
    expect(await sha1Hex("password")).toBe(
      "5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8",
    );
  });

  it("finds a suffix in a range response and ignores padding rows", () => {
    const body =
      "AAAA:0\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:9545824\r\nBBBB:3";
    expect(countInRange(body, "1E4C9B93F3F0682250B6CF8331B7EE68FD8")).toBe(
      9545824,
    );
    expect(countInRange(body, "AAAA")).toBe(0);
    expect(countInRange(body, "CCCC")).toBe(0);
  });

  it("sends only the 5-character prefix and flags a known password", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response("1E4C9B93F3F0682250B6CF8331B7EE68FD8:9545824\r\n"),
    );
    expect(
      await isPasswordPwned("password", fetchMock as unknown as typeof fetch),
    ).toBe(true);
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(url).toBe("https://api.pwnedpasswords.com/range/5BAA6");
    expect(url).not.toContain("1E4C9B93");
  });

  it("allows a password that is not in the response", async () => {
    const fetchMock = vi.fn(async () => new Response("ABCDE:5\r\n"));
    expect(
      await isPasswordPwned(
        "a-unique-passphrase-42",
        fetchMock as unknown as typeof fetch,
      ),
    ).toBe(false);
  });

  it("fails open when the service is down", async () => {
    const down = vi.fn(async () => {
      throw new Error("network");
    });
    expect(
      await isPasswordPwned("password", down as unknown as typeof fetch),
    ).toBe(false);
    const bad = vi.fn(async () => new Response("oops", { status: 503 }));
    expect(
      await isPasswordPwned("password", bad as unknown as typeof fetch),
    ).toBe(false);
  });
});
