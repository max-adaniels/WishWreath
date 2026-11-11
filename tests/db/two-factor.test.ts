// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { as, asLevel, count, fails, rows, setup, type Ctx } from "./harness";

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

/** Bob turns two-factor on. */
async function enable(
  userId: string,
  status: "verified" | "unverified" = "verified",
) {
  await as(c.db, null);
  await c.db.query(
    "insert into auth.mfa_factors (user_id, status) values ($1, $2)",
    [userId, status],
  );
}

const tables = [
  "profiles",
  "circles",
  "circle_members",
  "items",
  "item_links",
  "purchases",
  "activity",
];

describe("two-factor: a password-only session is locked out", () => {
  it("sees nothing and can change nothing, in any table", async () => {
    await enable(c.users.bob);
    await asLevel(c.db, c.users.bob, "aal1");
    for (const t of tables)
      expect(await count(c.db, `select 1 from ${t}`), t).toBe(0);
    expect(await count(c.db, "select 1 from circle_invites")).toBe(0);

    expect(
      await fails(
        c.db,
        "insert into items (circle_id, owner_id, category, title) values ($1, $2, 'want', 'x')",
        [c.circleId, c.users.bob],
      ),
    ).not.toBeNull();
  });

  it("cannot edit or delete what they own", async () => {
    await enable(c.users.bob);
    await asLevel(c.db, c.users.bob, "aal1");
    const upd = await c.db.query(
      "update items set title = 'hacked' where owner_id = $1",
      [c.users.bob],
    );
    const del = await c.db.query("delete from items where owner_id = $1", [
      c.users.bob,
    ]);
    expect(upd.affectedRows).toBe(0);
    expect(del.affectedRows).toBe(0);
    await as(c.db, null);
    expect(
      await count(
        c.db,
        "select 1 from items where owner_id = $1 and title = 'Hiking boots'",
        [c.users.bob],
      ),
    ).toBe(1);
  });

  it("cannot use any of the write functions", async () => {
    await enable(c.users.bob);
    await asLevel(c.db, c.users.bob, "aal1");
    expect(await fails(c.db, "select create_circle('Sneaky')")).toMatch(
      /not allowed/,
    );
    expect(
      await fails(c.db, "select mark_bought($1)", [c.items.scarf]),
    ).toMatch(/not allowed/);
    expect(
      await fails(c.db, "select unmark_bought($1)", [c.items.scarf]),
    ).toMatch(/not allowed/);
    expect(
      await fails(c.db, "select * from join_circle_by_code('12345678')"),
    ).toMatch(/not allowed/);
    expect(await fails(c.db, "select join_circle('whatever')")).toMatch(
      /invalid/,
    );
    expect(
      await fails(
        c.db,
        "select save_wish($1, null, 'want', 'x', null, null, '[]'::jsonb)",
        [c.circleId],
      ),
    ).not.toBeNull();
  });

  it("an owner at password-only level cannot hand over or manage the circle", async () => {
    await enable(c.users.alice);
    await asLevel(c.db, c.users.alice, "aal1");
    expect(
      await fails(c.db, "select transfer_ownership($1, $2)", [
        c.circleId,
        c.users.bob,
      ]),
    ).toMatch(/not allowed/);
    const upd = await c.db.query("update circles set name = 'Hacked'");
    const del = await c.db.query("delete from circles");
    expect(upd.affectedRows).toBe(0);
    expect(del.affectedRows).toBe(0);
  });

  it("cannot mark a gift as bought or take someone's place through a stolen password", async () => {
    await enable(c.users.bob);
    await asLevel(c.db, c.users.bob, "aal1");
    expect(
      await fails(c.db, "select mark_bought($1)", [c.items.scarf]),
    ).toMatch(/not allowed/);
    await as(c.db, null);
    expect(await count(c.db, "select 1 from purchases")).toBe(0);
  });
});

describe("two-factor: after the code is entered, everything works", () => {
  it("an aal2 session reads and writes normally", async () => {
    await enable(c.users.bob);
    await asLevel(c.db, c.users.bob, "aal2");
    expect(await count(c.db, "select 1 from items")).toBe(3);
    await c.db.query("select mark_bought($1)", [c.items.scarf]);
    await c.db.query("select unmark_bought($1)", [c.items.scarf]);
    const r = await rows<{ save_wish: string }>(
      c.db,
      "select save_wish($1, null, 'want', 'New wish', null, null, '[]'::jsonb)",
      [c.circleId],
    );
    expect(r[0].save_wish).toBeTruthy();
    expect(await fails(c.db, "select create_circle('My own')")).toBeNull();
  });

  it("an owner at aal2 can hand over the circle", async () => {
    await enable(c.users.alice);
    await asLevel(c.db, c.users.alice, "aal2");
    expect(
      await fails(c.db, "select transfer_ownership($1, $2)", [
        c.circleId,
        c.users.bob,
      ]),
    ).toBeNull();
  });
});

describe("two-factor: who is and is not affected", () => {
  it("people who have not turned it on are unaffected, at any level", async () => {
    await enable(c.users.bob);
    await as(c.db, c.users.cara);
    expect(await count(c.db, "select 1 from items")).toBe(3);
    await asLevel(c.db, c.users.cara, "aal1");
    expect(await count(c.db, "select 1 from items")).toBe(3);
    expect(
      await fails(c.db, "select mark_bought($1)", [c.items.scarf]),
    ).toBeNull();
  });

  it("a half-finished setup does not lock anyone out", async () => {
    await enable(c.users.bob, "unverified");
    await asLevel(c.db, c.users.bob, "aal1");
    expect(await count(c.db, "select 1 from items")).toBe(3);
  });

  it("someone else's second factor does not gate you", async () => {
    await enable(c.users.alice);
    await asLevel(c.db, c.users.cara, "aal1");
    expect(await count(c.db, "select 1 from circles")).toBe(1);
  });

  it("the server-side service role and invite previews are unaffected", async () => {
    await enable(c.users.bob);
    await as(c.db, null);
    expect(await count(c.db, "select 1 from items")).toBe(3);
    await c.db.exec("set role anon");
    expect(
      await count(c.db, "select * from invite_preview($1)", [c.token]),
    ).toBe(1);
  });

  it("the purchase secrecy rule still holds for a two-factor user at aal2", async () => {
    await enable(c.users.alice);
    await as(c.db, c.users.bob);
    await c.db.query("select mark_bought($1)", [c.items.scarf]);
    await asLevel(c.db, c.users.alice, "aal2");
    expect(await count(c.db, "select * from purchases")).toBe(0);
    expect(
      await count(c.db, "select * from activity where type = 'item_bought'"),
    ).toBe(0);
  });

  it("removing the factor lifts the lock", async () => {
    await enable(c.users.bob);
    await as(c.db, null);
    await c.db.query("delete from auth.mfa_factors where user_id = $1", [
      c.users.bob,
    ]);
    await asLevel(c.db, c.users.bob, "aal1");
    expect(await count(c.db, "select 1 from items")).toBe(3);
  });
});
