// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  as,
  asAnon,
  count,
  fails,
  rows,
  setup,
  sha256,
  type Ctx,
} from "./harness";

let c: Ctx;
beforeAll(async () => {
  c = await setup();
}, 60_000);
beforeEach(async () => {
  await c.db.exec("begin");
});
afterEach(async () => {
  await c.db.exec("rollback");
  await as(c.db, null);
});

async function makeInvite(
  token: string,
  opts: { expires?: string; maxUses?: number } = {},
) {
  await as(c.db, c.users.alice);
  await c.db.query(
    `insert into circle_invites (circle_id, token_hash, created_by, expires_at, max_uses)
     values ($1, $2, $3, coalesce($4::timestamptz, now() + interval '7 days'), $5)`,
    [
      c.circleId,
      sha256(token),
      c.users.alice,
      opts.expires ?? null,
      opts.maxUses ?? 20,
    ],
  );
}

describe("invite links and joining", () => {
  it("a verified user with a valid token joins and use_count goes up", async () => {
    await makeInvite("t1");
    await as(c.db, c.users.eve);
    const r = await rows<{ join_circle: string }>(
      c.db,
      "select join_circle('t1')",
    );
    expect(r[0].join_circle).toBe(c.circleId);
    expect(await count(c.db, "select 1 from circles")).toBe(1);

    await as(c.db, c.users.alice);
    const u = await rows<{ use_count: number }>(
      c.db,
      "select use_count from circle_invites where token_hash = $1",
      [sha256("t1")],
    );
    expect(u[0].use_count).toBe(1);
  });

  it("joining logs a member_joined entry visible to members", async () => {
    await makeInvite("t1");
    await as(c.db, c.users.eve);
    await c.db.query("select join_circle('t1')");
    await as(c.db, c.users.cara);
    expect(
      await count(
        c.db,
        "select 1 from activity where type = 'member_joined' and actor_id = $1",
        [c.users.eve],
      ),
    ).toBe(1);
  });

  it("an existing member using the link again does not use it up", async () => {
    await as(c.db, c.users.alice);
    const before = await rows<{ use_count: number }>(
      c.db,
      "select use_count from circle_invites where token_hash = $1",
      [sha256(c.token)],
    );
    await as(c.db, c.users.bob);
    await c.db.query("select join_circle($1)", [c.token]);
    await as(c.db, c.users.alice);
    const after = await rows<{ use_count: number }>(
      c.db,
      "select use_count from circle_invites where token_hash = $1",
      [sha256(c.token)],
    );
    expect(after[0].use_count).toBe(before[0].use_count);
  });

  it.each([
    ["unknown token", async () => undefined, "nope"],
    [
      "expired token",
      async () => makeInvite("old", { expires: "2000-01-01T00:00:00Z" }),
      "old",
    ],
    [
      "revoked token",
      async () => {
        await makeInvite("rev");
        await as(c.db, c.users.alice);
        await c.db.query(
          "update circle_invites set revoked_at = now() where token_hash = $1",
          [sha256("rev")],
        );
      },
      "rev",
    ],
  ])("%s is rejected with a generic error", async (_name, prepare, token) => {
    await prepare();
    await as(c.db, c.users.eve);
    expect(await fails(c.db, "select join_circle($1)", [token])).toMatch(
      /invalid/,
    );
    expect(await count(c.db, "select 1 from circles")).toBe(0);
  });

  it("a link with max_uses = 1 works once, then is full", async () => {
    await makeInvite("one", { maxUses: 1 });
    await as(c.db, c.users.eve);
    await c.db.query("select join_circle('one')");
    await as(c.db, c.users.frank);
    expect(await fails(c.db, "select join_circle('one')")).toMatch(/invalid/);
  });

  it("an unverified email cannot join", async () => {
    await makeInvite("t1");
    await as(c.db, c.users.dan);
    expect(await fails(c.db, "select join_circle('t1')")).toMatch(/invalid/);
  });

  it("an anonymous visitor cannot join", async () => {
    await makeInvite("t1");
    await asAnon(c.db);
    expect(await fails(c.db, "select join_circle('t1')")).toMatch(
      /permission denied/i,
    );
  });

  it("only the owner can see or create invites", async () => {
    await as(c.db, c.users.bob);
    expect(await count(c.db, "select 1 from circle_invites")).toBe(0);
    expect(
      await fails(
        c.db,
        `insert into circle_invites (circle_id, token_hash, created_by) values ($1, 'x', $2)`,
        [c.circleId, c.users.bob],
      ),
    ).toMatch(/row-level security/i);
  });

  it("the owner cannot tamper with use_count or the stored hash", async () => {
    await as(c.db, c.users.alice);
    expect(
      await fails(c.db, "update circle_invites set use_count = 0"),
    ).toMatch(/permission denied/i);
    expect(
      await fails(c.db, "update circle_invites set token_hash = 'x'"),
    ).toMatch(/permission denied/i);
  });
});
