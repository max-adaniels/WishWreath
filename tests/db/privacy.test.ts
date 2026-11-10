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

/** bob buys alice's scarf */
async function bobBuysScarf() {
  await as(c.db, c.users.bob);
  await c.db.query("select mark_bought($1)", [c.items.scarf]);
}

describe("purchase secrecy: the recipient must never learn about a purchase", () => {
  it("recipient reads zero purchase rows, while the row really exists", async () => {
    await bobBuysScarf();
    await as(c.db, null);
    expect(await count(c.db, "select 1 from purchases")).toBe(1);

    await as(c.db, c.users.alice);
    expect(await count(c.db, "select * from purchases")).toBe(0);
  });

  it("recipient cannot see a purchase by joining it onto their own items", async () => {
    await bobBuysScarf();
    await as(c.db, c.users.alice);
    const r = await rows<{ item_id: string | null }>(
      c.db,
      `select p.item_id from items i left join purchases p on p.item_id = i.id
       where i.owner_id = $1`,
      [c.users.alice],
    );
    expect(r.length).toBe(2);
    expect(r.every((x) => x.item_id === null)).toBe(true);
  });

  it("other members (buyer and bystander) do see the purchase", async () => {
    await bobBuysScarf();
    for (const who of [c.users.bob, c.users.cara]) {
      await as(c.db, who);
      const r = await rows<{ buyer_name: string }>(
        c.db,
        "select buyer_name from purchases",
      );
      expect(r).toEqual([{ buyer_name: "Bob" }]);
    }
  });

  it("recipient sees no bought or un-bought feed entries about their items", async () => {
    await bobBuysScarf();
    await as(c.db, c.users.bob);
    await c.db.query("select unmark_bought($1)", [c.items.scarf]);

    await as(c.db, c.users.alice);
    expect(
      await count(
        c.db,
        "select 1 from activity where type in ('item_bought','item_unbought')",
      ),
    ).toBe(0);

    await as(c.db, c.users.cara);
    const types = (
      await rows<{ type: string }>(
        c.db,
        "select type from activity where type in ('item_bought','item_unbought') order by id",
      )
    ).map((r) => r.type);
    expect(types).toEqual(["item_bought", "item_unbought"]);
  });

  it("after an undo the recipient still sees nothing", async () => {
    await bobBuysScarf();
    await as(c.db, c.users.bob);
    await c.db.query("select unmark_bought($1)", [c.items.scarf]);
    await as(c.db, c.users.alice);
    expect(await count(c.db, "select * from purchases")).toBe(0);
  });

  it("email outbox targets everyone except the recipient and the buyer", async () => {
    await bobBuysScarf();
    await as(c.db, null);
    const r = await rows<{ user_id: string }>(
      c.db,
      "select user_id from notification_outbox",
    );
    expect(r.map((x) => x.user_id)).toEqual([c.users.cara]);
  });

  it("clients cannot read the outbox at all", async () => {
    await bobBuysScarf();
    await as(c.db, c.users.cara);
    expect(await fails(c.db, "select * from notification_outbox")).toMatch(
      /permission denied/i,
    );
  });

  it("an owner cannot mark their own item as bought", async () => {
    await as(c.db, c.users.alice);
    expect(
      await fails(c.db, "select mark_bought($1)", [c.items.scarf]),
    ).toMatch(/not allowed/);
  });

  it("clients cannot write purchases or activity directly", async () => {
    await as(c.db, c.users.bob);
    expect(
      await fails(
        c.db,
        "insert into purchases (item_id, circle_id, buyer_id) values ($1,$2,$3)",
        [c.items.scarf, c.circleId, c.users.bob],
      ),
    ).toMatch(/permission denied/i);
    expect(
      await fails(
        c.db,
        "insert into activity (circle_id, type) values ($1, 'item_bought')",
        [c.circleId],
      ),
    ).toMatch(/permission denied/i);
  });

  it("two people cannot both buy the same item", async () => {
    await bobBuysScarf();
    await as(c.db, c.users.cara);
    expect(
      await fails(c.db, "select mark_bought($1)", [c.items.scarf]),
    ).toMatch(/duplicate key/);
  });

  it("only the buyer can undo a purchase", async () => {
    await bobBuysScarf();
    await as(c.db, c.users.cara);
    await c.db.query("select unmark_bought($1)", [c.items.scarf]);
    await as(c.db, null);
    expect(await count(c.db, "select 1 from purchases")).toBe(1);

    await as(c.db, c.users.bob);
    await c.db.query("select unmark_bought($1)", [c.items.scarf]);
    await as(c.db, null);
    expect(await count(c.db, "select 1 from purchases")).toBe(0);
  });

  it("a non-member sees nothing and cannot buy", async () => {
    await bobBuysScarf();
    await as(c.db, c.users.eve);
    for (const t of [
      "items",
      "purchases",
      "activity",
      "circles",
      "item_links",
    ]) {
      expect(await count(c.db, `select 1 from ${t}`)).toBe(0);
    }
    expect(
      await fails(c.db, "select mark_bought($1)", [c.items.scarf]),
    ).toMatch(/not allowed/);
  });

  it("an anonymous visitor sees nothing", async () => {
    await c.db.exec("reset role");
    await c.db.exec("set role anon");
    expect(await fails(c.db, "select * from items")).toMatch(
      /permission denied/i,
    );
  });
});
