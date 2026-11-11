// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { as, count, fails, rows, setup, type Ctx } from "./harness";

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

const deleteUser = (id: string) =>
  c.db.query("delete from auth.users where id = $1", [id]);

describe("deleting an account", () => {
  it("keeps the purchase but removes the buyer's name and link", async () => {
    await as(c.db, c.users.bob);
    await c.db.query("select mark_bought($1)", [c.items.scarf]);
    await as(c.db, null);
    await deleteUser(c.users.bob);

    const p = await rows<{
      buyer_id: string | null;
      buyer_name: string | null;
    }>(c.db, "select buyer_id, buyer_name from purchases");
    expect(p).toEqual([{ buyer_id: null, buyer_name: null }]);
  });

  it("only anonymises that person's purchases", async () => {
    await as(c.db, c.users.bob);
    await c.db.query("select mark_bought($1)", [c.items.scarf]);
    await as(c.db, c.users.cara);
    await c.db.query("select mark_bought($1)", [c.items.novel]);
    await as(c.db, null);
    await deleteUser(c.users.bob);

    const p = await rows<{ buyer_name: string | null }>(
      c.db,
      "select buyer_name from purchases order by buyer_name nulls first",
    );
    expect(p).toEqual([{ buyer_name: null }, { buyer_name: "Cara" }]);
  });

  it("removes their profile, memberships, items and links", async () => {
    await as(c.db, c.users.bob);
    await c.db.query(
      "insert into item_links (item_id, url) values ($1, 'https://a.test')",
      [c.items.boots],
    );
    await as(c.db, null);
    await deleteUser(c.users.bob);

    expect(
      await count(c.db, "select 1 from profiles where id = $1", [c.users.bob]),
    ).toBe(0);
    expect(
      await count(c.db, "select 1 from circle_members where user_id = $1", [
        c.users.bob,
      ]),
    ).toBe(0);
    expect(
      await count(c.db, "select 1 from items where owner_id = $1", [
        c.users.bob,
      ]),
    ).toBe(0);
    expect(await count(c.db, "select 1 from item_links")).toBe(0);
  });

  it("clears their name from feed entries they caused, without deleting the entries", async () => {
    await as(c.db, null);
    await deleteUser(c.users.bob);
    const left = await rows<{ actor_id: string | null }>(
      c.db,
      "select actor_id from activity where type = 'member_joined' order by id",
    );
    // Cara's join entry stays; Bob's own entry is gone with him (he was its subject).
    expect(left.every((r) => r.actor_id !== c.users.bob)).toBe(true);
    expect(left.length).toBeGreaterThanOrEqual(1);
  });

  it("is refused while they still own a circle", async () => {
    await as(c.db, null);
    expect(
      await fails(c.db, "delete from auth.users where id = $1", [
        c.users.alice,
      ]),
    ).toMatch(/foreign key/i);
  });

  it("works for an owner once ownership has been handed over", async () => {
    await as(c.db, c.users.alice);
    await c.db.query("select transfer_ownership($1, $2)", [
      c.circleId,
      c.users.bob,
    ]);
    await as(c.db, null);
    expect(
      await fails(c.db, "delete from auth.users where id = $1", [
        c.users.alice,
      ]),
    ).toBeNull();
    expect(await count(c.db, "select 1 from circles")).toBe(1);
  });

  it("removes the queued emails addressed to them", async () => {
    await as(c.db, c.users.bob);
    await c.db.query("select mark_bought($1)", [c.items.scarf]);
    await as(c.db, null);
    expect(
      await count(
        c.db,
        "select 1 from notification_outbox where user_id = $1",
        [c.users.cara],
      ),
    ).toBe(1);
    await deleteUser(c.users.cara);
    expect(
      await count(
        c.db,
        "select 1 from notification_outbox where user_id = $1",
        [c.users.cara],
      ),
    ).toBe(0);
  });
});
