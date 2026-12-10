// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEMO_FAMILY, DEMO_TARGET_WISH } from "../../scripts/demo-video/family";

describe("DEMO_FAMILY: the made-up family recorded in the demo video", () => {
  it("has Mum, Dad, Mia and Gran, all on the reserved .test domain", () => {
    expect(DEMO_FAMILY.users.map((u) => u.key)).toEqual([
      "mum",
      "dad",
      "mia",
      "gran",
    ]);
    for (const u of DEMO_FAMILY.users) {
      expect(u.email).toMatch(/@demo\.wishwreath\.test$/);
    }
  });

  it("is in a Circle called Christmas 2026", () => {
    expect(DEMO_FAMILY.circleName).toBe("Christmas 2026");
  });

  it("uses all four kinds of wish", () => {
    expect(new Set(DEMO_FAMILY.wishes.map((w) => w.category))).toEqual(
      new Set(["want", "need", "wear", "read"]),
    );
  });

  it("gives every member at least two wishes", () => {
    for (const u of DEMO_FAMILY.users) {
      expect(
        DEMO_FAMILY.wishes.filter((w) => w.owner === u.key).length,
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it("keeps every wish within the database's limits", () => {
    for (const w of DEMO_FAMILY.wishes) {
      expect(w.title.length).toBeGreaterThanOrEqual(1);
      expect(w.title.length).toBeLessThanOrEqual(120);
      expect(w.links.length).toBeLessThanOrEqual(5);
      for (const l of w.links) expect(l.url).toMatch(/^https:\/\//);
    }
  });

  it("has unique wish keys", () => {
    const keys = DEMO_FAMILY.wishes.map((w) => w.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("never contains the real family's name", () => {
    expect(JSON.stringify(DEMO_FAMILY)).not.toMatch(/max|daniels/i);
  });

  it("leaves the wish Dad buys on camera belonging to Mum and unbought", () => {
    const target = DEMO_FAMILY.wishes.find((w) => w.key === DEMO_TARGET_WISH);
    expect(target?.owner).toBe("mum");
    expect(DEMO_FAMILY.purchases.map((p) => p.wish)).not.toContain(
      DEMO_TARGET_WISH,
    );
  });

  it("only has purchases of real wishes, never by the wish's owner", () => {
    for (const p of DEMO_FAMILY.purchases) {
      const wish = DEMO_FAMILY.wishes.find((w) => w.key === p.wish);
      expect(wish).toBeDefined();
      expect(p.buyer).not.toBe(wish?.owner);
    }
  });
});
