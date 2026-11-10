import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Source-level guard for the purchase-secrecy rule. The database enforces it, but a mistake in
 * the app (for example reading purchases on "My list") would be easy to make later, so this
 * fails the build if purchases are touched anywhere except the one page that must show them.
 */
const SRC = path.resolve(__dirname, "../..");
const ALLOWED = [
  path.join(
    "app",
    "(app)",
    "circles",
    "[circleId]",
    "members",
    "[userId]",
    "page.tsx",
  ),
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

  it("the member page is never used for your own list", () => {
    const page = files.find((f) => ALLOWED.includes(f.rel));
    expect(page?.text).toMatch(
      /redirect\(`\/circles\/\$\{circleId\}\/my-list`\)/,
    );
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
