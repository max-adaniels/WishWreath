import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Source-level guard for the purchase-secrecy rule. The database enforces it, but a mistake in
 * the app (for example reading purchases on "My list") would be easy to make later, so this
 * fails the build if purchases are touched anywhere except the one page that must show them.
 */
const SRC = path.resolve(__dirname, "../..");
const MEMBER_PAGE = path.join(
  "app",
  "(app)",
  "circles",
  "[circleId]",
  "members",
  "[userId]",
  "page.tsx",
);
// The email sender checks, with the server-only admin client, that a purchase still stands.
const EMAIL_SENDER = path.join("lib", "notifications", "process.ts");
// The data download lists only the gifts YOU marked as bought (buyer_id = you). You can never
// be the buyer of your own item, so this can never reveal a purchase of your own wishes.
const DATA_EXPORT = path.join("app", "(app)", "account", "export", "route.ts");
// The Circle home page shows everyone else's lists with their bought marks. The database hides
// marks on your own items from you, and the page renders only other people's lists.
const CIRCLE_PAGE = path.join(
  "app",
  "(app)",
  "circles",
  "[circleId]",
  "page.tsx",
);
// The owner's Circle backup lists other people's bought marks. It reads with the owner's own
// session (so the database hides marks on their wishes) and the builder drops them again.
const CIRCLE_BACKUP = path.join(
  "app",
  "(app)",
  "circles",
  "[circleId]",
  "export",
  "route.ts",
);
const ALLOWED = [
  MEMBER_PAGE,
  CIRCLE_PAGE,
  EMAIL_SENDER,
  DATA_EXPORT,
  CIRCLE_BACKUP,
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    const isCode = /\.(ts|tsx)$/.test(name);
    const isTest = /\.test\.(ts|tsx)$/.test(name);
    return isCode && !isTest ? [full] : [];
  });
}

const files = sourceFiles(SRC).map((f) => ({
  rel: path.relative(SRC, f),
  text: readFileSync(f, "utf8"),
}));

describe("purchase secrecy (app code)", () => {
  it("finds the source files it is meant to scan", () => {
    expect(files.length).toBeGreaterThan(30);
    expect(files.some((f) => f.rel.includes("my-list"))).toBe(true);
  });

  it("only the other-members page reads the purchases table", () => {
    const offenders = files
      .filter((f) => !ALLOWED.includes(f.rel))
      .filter((f) => /["'`]purchases["'`]|\bpurchases\s*\(/.test(f.text))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("nothing subscribes to live changes on purchases", () => {
    const offenders = files
      .filter((f) => /table:\s*["'`]purchases["'`]/.test(f.text))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("the Circle page lists only other people, never your own list with bought marks", () => {
    const page = files.find((f) => f.rel === CIRCLE_PAGE);
    expect(page?.text).toMatch(/others = members\.filter/);
    expect(page?.text).toMatch(/others\.map\(/);
    expect(page?.text).not.toMatch(
      /members\.map\(\(m\) => \(\s*<MemberWishlist/,
    );
  });

  it("the Circle backup is owner-only, uses the signed-in session, and goes through the builder", () => {
    const route = files.find((f) => f.rel === CIRCLE_BACKUP);
    expect(route?.text).toContain("supabase/server");
    expect(route?.text).not.toContain("createAdminClient");
    expect(route?.text).toMatch(/circle\.owner_id !== user\.id/);
    expect(route?.text).toContain("buildCircleBackup");
  });

  it("the member page is never used for your own list", () => {
    const page = files.find((f) => f.rel === MEMBER_PAGE);
    expect(page?.text).toMatch(
      /redirect\(`\/circles\/\$\{circleId\}\/my-list`\)/,
    );
  });

  it("the email sender reads purchases only with the server-only admin client", () => {
    const sender = files.find((f) => f.rel === EMAIL_SENDER);
    expect(sender?.text).toContain('import "server-only"');
    expect(sender?.text).toContain("createAdminClient");
    expect(sender?.text).not.toContain("supabase/server");
  });

  it("the data download reads only purchases made by the signed-in person", () => {
    const route = files.find((f) => f.rel === DATA_EXPORT);
    expect(route?.text).toMatch(/from\("purchases"\)/);
    expect(route?.text).toMatch(/\.eq\("buyer_id", user\.id\)/);
  });

  it("My list and its helpers never mention bought state", () => {
    const own = files.filter(
      (f) =>
        f.rel.includes(`my-list${path.sep}`) ||
        f.rel.startsWith(path.join("lib", "wishes", "queries")) ||
        f.rel.startsWith(path.join("components", "wishes", "item-dialog")) ||
        f.rel.startsWith(path.join("components", "wishes", "item-form")),
    );
    expect(own.length).toBeGreaterThanOrEqual(4);
    for (const f of own) {
      expect(f.text, f.rel).not.toMatch(
        /mark_bought|BoughtButton|buyerLabel|bought_by/,
      );
    }
  });
});
