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

const transfer = (to: string) =>
  c.db.query("select transfer_ownership($1, $2)", [c.circleId, to]);

describe("transfer_ownership", () => {
  it("hands the circle to another member and demotes the old owner", async () => {
    await as(c.db, c.users.alice);
    await transfer(c.users.bob);

    await as(c.db, null);
    const roles = await rows<{ user_id: string; role: string }>(
      c.db,
      "select user_id, role from circle_members where circle_id = $1",
      [c.circleId],
    );
    const byUser = Object.fromEntries(roles.map((r) => [r.user_id, r.role]));
    expect(byUser[c.users.bob]).toBe("owner");
    expect(byUser[c.users.alice]).toBe("member");
    expect(byUser[c.users.cara]).toBe("member");

    const circle = await rows<{ owner_id: string }>(
      c.db,
      "select owner_id from circles",
    );
    expect(circle[0].owner_id).toBe(c.users.bob);
  });

  it("the new owner gains owner powers and the old owner loses them", async () => {
    await as(c.db, c.users.alice);
    await transfer(c.users.bob);

    await as(c.db, c.users.bob);
    expect(await count(c.db, "select 1 from circle_invites")).toBeGreaterThan(
      0,
    );

    await as(c.db, c.users.alice);
    expect(await count(c.db, "select 1 from circle_invites")).toBe(0);
    expect(
      await fails(c.db, "select transfer_ownership($1, $2)", [
        c.circleId,
        c.users.cara,
      ]),
    ).toMatch(/not allowed/);
  });

  it("logs a feed entry that every member can see", async () => {
    await as(c.db, c.users.alice);
    await transfer(c.users.bob);
    for (const who of [c.users.alice, c.users.bob, c.users.cara]) {
      await as(c.db, who);
      expect(
        await count(
          c.db,
          "select 1 from activity where type = 'ownership_transferred'",
        ),
      ).toBe(1);
    }
  });

  it.each([
    ["a non-owner member", "bob", "cara"],
    ["an outsider", "eve", "bob"],
  ])("%s cannot transfer ownership", async (_label, who, target) => {
    await as(c.db, c.users[who as keyof typeof c.users]);
    expect(
      await fails(c.db, "select transfer_ownership($1, $2)", [
        c.circleId,
        c.users[target as keyof typeof c.users],
      ]),
    ).toMatch(/not allowed/);
  });

  it("cannot hand the circle to yourself, a non-member or the owner row", async () => {
    await as(c.db, c.users.alice);
    for (const target of [c.users.alice, c.users.eve, c.users.dan]) {
      expect(
        await fails(c.db, "select transfer_ownership($1, $2)", [
          c.circleId,
          target,
        ]),
      ).toMatch(/not allowed/);
    }
  });

  it("a failed transfer leaves the owner unchanged", async () => {
    await as(c.db, c.users.alice);
    await fails(c.db, "select transfer_ownership($1, $2)", [
      c.circleId,
      c.users.eve,
    ]);
    await as(c.db, null);
    const owner = await rows<{ user_id: string }>(
      c.db,
      "select user_id from circle_members where role = 'owner'",
    );
    expect(owner).toEqual([{ user_id: c.users.alice }]);
  });

  it("owners can still delete their account after handing the circle over", async () => {
    await as(c.db, c.users.alice);
    await transfer(c.users.bob);
    await as(c.db, null);
    expect(
      await fails(c.db, "delete from auth.users where id = $1", [
        c.users.alice,
      ]),
    ).toBeNull();
  });
});

describe("invite_preview", () => {
  it("shows the circle and owner names for a valid link, even when signed out", async () => {
    await asAnon(c.db);
    const r = await rows<{
      circle_id: string;
      circle_name: string;
      owner_name: string;
    }>(c.db, "select * from invite_preview($1)", [c.token]);
    expect(r).toEqual([
      {
        circle_id: c.circleId,
        circle_name: "Smith Family",
        owner_name: "Alice",
      },
    ]);
  });

  it("works for a signed-in user who is not a member", async () => {
    await as(c.db, c.users.eve);
    expect(
      await count(c.db, "select * from invite_preview($1)", [c.token]),
    ).toBe(1);
  });

  async function invite(token: string, expires: string, maxUses = 20) {
    await as(c.db, c.users.alice);
    await c.db.query(
      `insert into circle_invites (circle_id, token_hash, created_by, expires_at, max_uses)
       values ($1, $2, $3, $4::timestamptz, $5)`,
      [c.circleId, sha256(token), c.users.alice, expires, maxUses],
    );
  }

  it("returns nothing for unknown, expired, revoked or used-up links", async () => {
    await invite("expired", "2000-01-01T00:00:00Z");
    await invite("revoked", "2999-01-01T00:00:00Z");
    await c.db.query(
      "update circle_invites set revoked_at = now() where token_hash = $1",
      [sha256("revoked")],
    );
    await invite("single", "2999-01-01T00:00:00Z", 1);
    await as(c.db, c.users.eve);
    await c.db.query("select join_circle('single')");

    await asAnon(c.db);
    for (const token of ["unknown", "expired", "revoked", "single"]) {
      expect(
        await count(c.db, "select * from invite_preview($1)", [token]),
      ).toBe(0);
    }
  });

  it("does not let a signed-out visitor read any table", async () => {
    await asAnon(c.db);
    expect(await fails(c.db, "select * from circles")).toMatch(
      /permission denied/i,
    );
    expect(await fails(c.db, "select * from profiles")).toMatch(
      /permission denied/i,
    );
  });

  it("ownership transfer is not callable by anonymous visitors", async () => {
    await asAnon(c.db);
    expect(
      await fails(c.db, "select transfer_ownership($1, $2)", [
        c.circleId,
        c.users.bob,
      ]),
    ).toMatch(/permission denied/i);
  });
});
