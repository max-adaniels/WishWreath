import { describe, expect, it } from "vitest";
import { describeActivity } from "./feed";
import { inviteStatus } from "./invite";
import { generateInviteToken, hashInviteToken } from "./invite-token";
import { createCircleSchema, inviteOptionsSchema } from "./validation";
import { formatDate } from "@/lib/format";

describe("invite tokens", () => {
  it("are 256 bits, URL-safe and never repeat", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const t = generateInviteToken();
      expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/); // 32 bytes in base64url
      seen.add(t);
    }
    expect(seen.size).toBe(200);
  });

  it("hash to the same SHA-256 hex the database computes", () => {
    // sha256("abc"), a published test vector
    expect(hashInviteToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("inviteStatus", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  const base = {
    expires_at: "2026-12-05T00:00:00Z",
    use_count: 1,
    max_uses: 20,
    revoked_at: null,
  };

  it("active, expired, revoked and full", () => {
    expect(inviteStatus(base, now)).toBe("active");
    expect(
      inviteStatus({ ...base, expires_at: "2026-11-30T00:00:00Z" }, now),
    ).toBe("expired");
    expect(
      inviteStatus({ ...base, revoked_at: "2026-12-01T00:00:00Z" }, now),
    ).toBe("revoked");
    expect(inviteStatus({ ...base, use_count: 20 }, now)).toBe("full");
  });

  it("revoked wins over expired and full", () => {
    expect(
      inviteStatus(
        {
          expires_at: "2000-01-01T00:00:00Z",
          use_count: 5,
          max_uses: 5,
          revoked_at: "2026-01-01T00:00:00Z",
        },
        now,
      ),
    ).toBe("revoked");
  });
});

describe("validation", () => {
  it("circle names are trimmed and 2 to 50 characters", () => {
    expect(createCircleSchema.parse({ name: "  Smith Family " }).name).toBe(
      "Smith Family",
    );
    expect(createCircleSchema.safeParse({ name: "A" }).success).toBe(false);
    expect(createCircleSchema.safeParse({ name: " " }).success).toBe(false);
    expect(createCircleSchema.safeParse({ name: "x".repeat(51) }).success).toBe(
      false,
    );
  });

  it("invite options accept only the offered choices", () => {
    const id = "123e4567-e89b-12d3-a456-426614174000";
    expect(
      inviteOptionsSchema.safeParse({ circleId: id, days: "7", maxUses: "20" })
        .success,
    ).toBe(true);
    expect(
      inviteOptionsSchema.safeParse({
        circleId: id,
        days: "365",
        maxUses: "20",
      }).success,
    ).toBe(false);
    expect(
      inviteOptionsSchema.safeParse({
        circleId: id,
        days: "7",
        maxUses: "9999",
      }).success,
    ).toBe(false);
    expect(
      inviteOptionsSchema.safeParse({
        circleId: "nope",
        days: "7",
        maxUses: "20",
      }).success,
    ).toBe(false);
  });
});

describe("describeActivity", () => {
  const alice = { display_name: "Alice" };
  const bob = { display_name: "Bob" };

  it("writes one sentence per entry type", () => {
    expect(
      describeActivity({
        type: "member_joined",
        item_title: null,
        actor: bob,
        subject: bob,
      }),
    ).toBe("Bob joined the Circle");
    expect(
      describeActivity({
        type: "member_left",
        item_title: null,
        actor: bob,
        subject: bob,
      }),
    ).toBe("Bob left the Circle");
    expect(
      describeActivity({
        type: "item_added",
        item_title: "Scarf",
        actor: alice,
        subject: alice,
      }),
    ).toBe("Alice added “Scarf”");
    expect(
      describeActivity({
        type: "item_bought",
        item_title: "Scarf",
        actor: bob,
        subject: alice,
      }),
    ).toBe("Bob bought “Scarf” for Alice");
    expect(
      describeActivity({
        type: "ownership_transferred",
        item_title: null,
        actor: alice,
        subject: bob,
      }),
    ).toBe("Alice made Bob the Circle owner");
  });

  it("names people who have left as a former member", () => {
    expect(
      describeActivity({
        type: "member_left",
        item_title: null,
        actor: null,
        subject: null,
      }),
    ).toBe("A former member left the Circle");
  });
});

describe("formatDate", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  it("omits the year for this year only", () => {
    expect(formatDate("2026-12-24T10:00:00Z", now)).toBe("24 Dec");
    expect(formatDate("2027-01-03T10:00:00Z", now)).toBe("3 Jan 2027");
  });
});
