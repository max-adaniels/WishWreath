import { describe, expect, it } from "vitest";
import { composeMessage, escapeHtml } from "./compose";
import { planBatches, type OutboxRow, type PlanContext } from "./plan";
import { signUnsubscribe, verifyUnsubscribe } from "./unsubscribe-token";

const now = new Date("2026-12-10T08:00:00Z");

const row = (
  over: Omit<Partial<OutboxRow>, "activity"> & {
    activity?: Partial<NonNullable<OutboxRow["activity"]>> | null;
  } = {},
): OutboxRow => {
  const { activity, ...rest } = over;
  return {
    id: 1,
    user_id: "cara",
    created_at: "2026-12-10T07:00:00Z",
    activity:
      activity === null
        ? null
        : {
            id: 10,
            type: "item_bought",
            item_id: "scarf",
            item_title: "Blue scarf",
            circle_id: "circle1",
            actor_id: "bob",
            subject_user_id: "alice",
            ...activity,
          },
    ...rest,
  };
};

const ctx = (over: Partial<PlanContext> = {}): PlanContext => ({
  mode: "digest",
  now,
  stillBought: new Set(["scarf", "novel"]),
  prefs: new Map([
    ["cara", "daily"],
    ["dan", "instant"],
    ["eve", "off"],
  ]),
  names: new Map([
    ["alice", "Alice"],
    ["bob", "Bob"],
    ["cara", "Cara"],
  ]),
  circleNames: new Map([["circle1", "Smith Family"]]),
  ...over,
});

describe("planBatches: who gets an email", () => {
  it("sends one batch per person with every purchase for them", () => {
    const r = planBatches(
      [
        row({ id: 1 }),
        row({
          id: 2,
          activity: { id: 11, item_id: "novel", item_title: "A good novel" },
        }),
      ],
      ctx(),
    );
    expect(r.skip).toEqual([]);
    expect(r.send).toHaveLength(1);
    expect(r.send[0].rowIds).toEqual([1, 2]);
    expect(r.send[0].entries[0]).toEqual({
      buyer: "Bob",
      forName: "Alice",
      itemTitle: "Blue scarf",
      circleId: "circle1",
      circleName: "Smith Family",
    });
  });

  it("never emails the person the gift is for, even if queued by mistake", () => {
    const r = planBatches(
      [row({ user_id: "alice" })],
      ctx({ prefs: new Map([["alice", "instant"]]) }),
    );
    expect(r.send).toEqual([]);
    expect(r.skip).toEqual([1]);
  });

  it("never emails the buyer", () => {
    const r = planBatches(
      [row({ user_id: "bob" })],
      ctx({ prefs: new Map([["bob", "daily"]]) }),
    );
    expect(r.send).toEqual([]);
    expect(r.skip).toEqual([1]);
  });

  it("drops emails for purchases that were undone in the meantime", () => {
    const r = planBatches([row()], ctx({ stillBought: new Set() }));
    expect(r.send).toEqual([]);
    expect(r.skip).toEqual([1]);
  });

  it("closes rows for people who switched notifications off", () => {
    const r = planBatches([row({ user_id: "eve" })], ctx());
    expect(r.send).toEqual([]);
    expect(r.skip).toEqual([1]);
  });

  it("drops rows older than three days instead of sending them late", () => {
    const r = planBatches([row({ created_at: "2026-12-06T07:00:00Z" })], ctx());
    expect(r.send).toEqual([]);
    expect(r.skip).toEqual([1]);
  });

  it("only ever sends purchase entries", () => {
    const r = planBatches(
      [
        row({ activity: { type: "member_joined" } }),
        row({ id: 2, activity: null }),
      ],
      ctx(),
    );
    expect(r.send).toEqual([]);
    expect(r.skip).toEqual([1, 2]);
  });

  it("instant runs handle only instant people and leave daily rows queued for the digest", () => {
    const rows = [
      row({ id: 1, user_id: "cara" }),
      row({ id: 2, user_id: "dan" }),
    ];
    const r = planBatches(rows, ctx({ mode: "instant" }));
    expect(r.send.map((b) => b.userId)).toEqual(["dan"]);
    expect(r.skip).toEqual([]); // cara's row is neither sent nor closed
  });

  it("the daily run also picks up instant people whose earlier send failed", () => {
    const r = planBatches([row({ user_id: "dan" })], ctx({ mode: "digest" }));
    expect(r.send.map((b) => b.userId)).toEqual(["dan"]);
  });

  it("uses safe fallbacks when a name is missing", () => {
    const r = planBatches(
      [row()],
      ctx({ names: new Map(), circleNames: new Map() }),
    );
    expect(r.send[0].entries[0]).toMatchObject({
      buyer: "Someone",
      forName: "a member",
      circleName: "your Circle",
    });
  });
});

describe("composeMessage", () => {
  const entry = {
    buyer: "Bob",
    forName: "Alice",
    itemTitle: "Blue scarf",
    circleId: "circle1",
    circleName: "Smith Family",
  };
  const base = {
    recipientName: "Cara",
    baseUrl: "https://wish-wreath.vercel.app",
    unsubscribeUrl: "https://wish-wreath.vercel.app/unsubscribe?token=t",
  };

  it("writes a single-purchase email with a link and an unsubscribe link", () => {
    const m = composeMessage({ ...base, entries: [entry] });
    expect(m.subject).toBe("“Blue scarf” has been bought for Alice");
    expect(m.text).toContain("Hi Cara,");
    expect(m.text).toContain(
      "Bob bought “Blue scarf” for Alice in Smith Family",
    );
    expect(m.text).toContain("https://wish-wreath.vercel.app/circles/circle1");
    expect(m.text).toContain("unsubscribe?token=t");
    expect(m.html).toContain("unsubscribe?token=t");
  });

  it("groups a digest by Circle", () => {
    const m = composeMessage({
      ...base,
      entries: [
        entry,
        { ...entry, itemTitle: "A good novel" },
        {
          ...entry,
          circleId: "circle2",
          circleName: "In-laws",
          itemTitle: "Mug",
        },
      ],
    });
    expect(m.subject).toBe("3 gifts have been bought in your Circles");
    expect(m.text).toContain("Smith Family");
    expect(m.text).toContain("In-laws");
    expect(m.text.match(/•/g)).toHaveLength(3);
  });

  it("escapes anything a member typed so it cannot inject markup", () => {
    const m = composeMessage({
      ...base,
      recipientName: "<b>Cara</b>",
      entries: [
        { ...entry, itemTitle: '<img src=x onerror="alert(1)">', buyer: "A&B" },
      ],
    });
    expect(m.html).not.toContain("<img");
    expect(m.html).not.toContain("<b>Cara");
    expect(m.html).toContain("&lt;img");
    expect(m.html).toContain("A&amp;B");
  });

  it("escapes quotes and angle brackets", () => {
    expect(escapeHtml(`<a href="x">'&</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&lt;/a&gt;",
    );
  });
});

describe("unsubscribe tokens", () => {
  const secret = "test-secret-value";
  const user = "123e4567-e89b-12d3-a456-426614174000";

  it("round-trips for the right user", () => {
    expect(verifyUnsubscribe(signUnsubscribe(user, secret), secret)).toBe(user);
  });

  it("rejects a token for another user, a wrong secret, tampering and junk", () => {
    const token = signUnsubscribe(user, secret);
    const other = signUnsubscribe(
      "223e4567-e89b-12d3-a456-426614174000",
      secret,
    );
    expect(verifyUnsubscribe(token, "other-secret")).toBeNull();
    expect(
      verifyUnsubscribe(
        token.replace(user, "223e4567-e89b-12d3-a456-426614174000"),
        secret,
      ),
    ).toBeNull();
    expect(verifyUnsubscribe(token.slice(0, -2) + "xx", secret)).toBeNull();
    expect(verifyUnsubscribe(other.split(".")[1], secret)).toBeNull();
    expect(verifyUnsubscribe("", secret)).toBeNull();
    expect(verifyUnsubscribe(".abc", secret)).toBeNull();
    expect(verifyUnsubscribe(token, "")).toBeNull();
  });
});
