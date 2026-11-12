import { describe, expect, it } from "vitest";
import { backupFileName, buildCircleBackup, type BackupInput } from "./backup";

const input: BackupInput = {
  circleName: "Christmas 2026",
  ownerId: "alice",
  members: [
    {
      user_id: "alice",
      role: "owner",
      joined_at: "2026-11-01",
      profiles: { display_name: "Alice" },
    },
    {
      user_id: "bob",
      role: "member",
      joined_at: "2026-11-02",
      profiles: { display_name: "Bob" },
    },
  ],
  items: [
    {
      id: "scarf",
      owner_id: "alice",
      category: "wear",
      title: "Scarf",
      note: null,
      price_cents: 25000,
      created_at: "2026-11-03",
      item_links: [],
    },
    {
      id: "boots",
      owner_id: "bob",
      category: "want",
      title: "Boots",
      note: "Size 9",
      price_cents: null,
      created_at: "2026-11-04",
      item_links: [
        { url: "https://b.test", label: "Second", position: 2 },
        { url: "https://a.test", label: null, position: 1 },
      ],
    },
  ],
  purchases: [
    { item_id: "boots", buyer_name: "Cara", purchased_at: "2026-11-05" },
    // Should never reach the owner, but the backup must drop it even if it did.
    { item_id: "scarf", buyer_name: "Bob", purchased_at: "2026-11-06" },
  ],
};

describe("circle backup", () => {
  const out = buildCircleBackup(input, new Date("2026-12-01T10:00:00Z"));

  it("lists the members and everyone's wishes with links in order", () => {
    expect(out.members.map((m) => m.name)).toEqual(["Alice", "Bob"]);
    const bob = out.lists.find((l) => l.member === "Bob");
    expect(bob?.wishes[0].links.map((l) => l.url)).toEqual([
      "https://a.test",
      "https://b.test",
    ]);
    expect(bob?.wishes[0].priceRand).toBeNull();
    expect(
      out.lists.find((l) => l.member === "Alice")?.wishes[0].priceRand,
    ).toBe(250);
  });

  it("shows who bought other people's wishes", () => {
    const boots = out.lists.find((l) => l.member === "Bob")?.wishes[0];
    expect(boots).toMatchObject({ boughtBy: "Cara", boughtAt: "2026-11-05" });
  });

  it("never includes a bought mark on the owner's own wishes", () => {
    const scarf = out.lists.find((l) => l.member === "Alice")?.wishes[0];
    expect(scarf).not.toHaveProperty("boughtBy");
    expect(JSON.stringify(out)).not.toContain("2026-11-06");
  });

  it("leaves out email addresses, invites and ids", () => {
    const text = JSON.stringify(out);
    expect(text).not.toMatch(/@|invite|token|code|user_id/i);
  });

  it("names a former member when the buyer is gone", () => {
    const o = buildCircleBackup({
      ...input,
      purchases: [
        { item_id: "boots", buyer_name: null, purchased_at: "2026-11-05" },
      ],
    });
    expect(o.lists[1].wishes[0]).toMatchObject({ boughtBy: "a former member" });
  });

  it("makes a safe file name", () => {
    expect(backupFileName("Christmas 2026!", new Date("2026-12-01"))).toBe(
      "wishwreath-christmas-2026-2026-12-01.json",
    );
    expect(backupFileName("???", new Date("2026-12-01"))).toBe(
      "wishwreath-circle-2026-12-01.json",
    );
  });
});
