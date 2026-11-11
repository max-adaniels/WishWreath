import { describe, expect, it } from "vitest";
import { buildExport, type ExportInput } from "./export";
import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  updateNameSchema,
} from "./validation";

describe("account validation", () => {
  it("names are trimmed and 1 to 50 characters", () => {
    expect(updateNameSchema.parse({ name: "  Sam " }).name).toBe("Sam");
    expect(updateNameSchema.safeParse({ name: " " }).success).toBe(false);
    expect(updateNameSchema.safeParse({ name: "x".repeat(51) }).success).toBe(
      false,
    );
  });

  it("an email change needs a valid address and the password", () => {
    expect(
      changeEmailSchema.safeParse({ email: "New@Example.com", password: "x" })
        .success,
    ).toBe(true);
    expect(
      changeEmailSchema.parse({ email: " New@Example.com ", password: "x" })
        .email,
    ).toBe("new@example.com");
    expect(
      changeEmailSchema.safeParse({ email: "nope", password: "x" }).success,
    ).toBe(false);
    expect(
      changeEmailSchema.safeParse({ email: "a@b.co", password: "" }).success,
    ).toBe(false);
  });

  it("a password change needs the current one, 8+ characters, a match, and a different password", () => {
    const ok = {
      current: "old-password-1",
      password: "new-password-2",
      confirm: "new-password-2",
    };
    expect(changePasswordSchema.safeParse(ok).success).toBe(true);
    expect(changePasswordSchema.safeParse({ ...ok, current: "" }).success).toBe(
      false,
    );
    expect(
      changePasswordSchema.safeParse({
        ...ok,
        password: "short",
        confirm: "short",
      }).success,
    ).toBe(false);
    const mismatch = changePasswordSchema.safeParse({
      ...ok,
      confirm: "different-3",
    });
    expect(mismatch.success).toBe(false);
    const same = changePasswordSchema.safeParse({
      current: "same-password-1",
      password: "same-password-1",
      confirm: "same-password-1",
    });
    expect(same.success).toBe(false);
  });

  it("deleting an account needs the password", () => {
    expect(deleteAccountSchema.safeParse({ password: "x" }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ password: "" }).success).toBe(false);
  });
});

describe("buildExport", () => {
  const input: ExportInput = {
    email: "sam@example.com",
    profile: {
      display_name: "Sam",
      email_pref: "daily",
      created_at: "2026-11-01T10:00:00Z",
    },
    memberships: [
      {
        role: "member",
        joined_at: "2026-11-02T10:00:00Z",
        circles: { name: "Smith Family" },
      },
    ],
    items: [
      {
        category: "wear",
        title: "Blue scarf",
        note: "Wool",
        price_cents: 129950,
        created_at: "2026-11-03T10:00:00Z",
        circle: { name: "Smith Family" },
        item_links: [
          { url: "https://b.test", label: null, position: 1 },
          { url: "https://a.test", label: "Shop A", position: 0 },
        ],
      },
    ],
    purchases: [
      { purchased_at: "2026-11-04T10:00:00Z", item: { title: "Mug" } },
    ],
  };

  it("includes the person's own account, circles, wishes and purchases", () => {
    const out = buildExport(input, new Date("2026-12-01T00:00:00Z"));
    expect(out.exportedAt).toBe("2026-12-01T00:00:00.000Z");
    expect(out.account).toEqual({
      email: "sam@example.com",
      displayName: "Sam",
      emailNotifications: "daily",
      createdAt: "2026-11-01T10:00:00Z",
    });
    expect(out.circles).toEqual([
      {
        name: "Smith Family",
        role: "member",
        joinedAt: "2026-11-02T10:00:00Z",
      },
    ]);
    expect(out.wishes[0]).toMatchObject({
      title: "Blue scarf",
      priceCents: 129950,
      priceRand: 1299.5,
      circle: "Smith Family",
    });
    expect(out.giftsIMarkedAsBought).toEqual([
      { item: "Mug", markedAt: "2026-11-04T10:00:00Z" },
    ]);
  });

  it("keeps links in the order they were entered", () => {
    const out = buildExport(input);
    expect(out.wishes[0].links.map((l) => l.url)).toEqual([
      "https://a.test",
      "https://b.test",
    ]);
  });

  it("handles missing values without failing", () => {
    const out = buildExport({
      email: null,
      profile: null,
      memberships: [],
      items: [],
      purchases: [],
    });
    expect(out.account.displayName).toBeNull();
    expect(out.wishes).toEqual([]);
  });

  it("never includes anyone else's name or wishes (only fields from the input)", () => {
    const json = JSON.stringify(buildExport(input));
    expect(json).not.toMatch(/alice|bob|owner_id|buyer|user_id/i);
  });
});
