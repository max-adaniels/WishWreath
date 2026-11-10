// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { affected, as, count, fails, setup, type Ctx } from "./harness";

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

const addLink = (url: string) =>
  c.db.query("insert into item_links (item_id, url) values ($1, $2)", [
    c.items.scarf,
    url,
  ]);

describe("wish items and links", () => {
  it("allows 5 links per item and rejects the 6th", async () => {
    await as(c.db, c.users.alice);
    for (let i = 1; i <= 5; i++) await addLink(`https://shop.test/${i}`);
    await c.db.exec("savepoint s");
    await expect(addLink("https://shop.test/6")).rejects.toThrow(
      /at most 5 links/,
    );
    await c.db.exec("rollback to savepoint s");
    expect(await count(c.db, "select 1 from item_links")).toBe(5);
  });

  it.each([
    "javascript:alert(1)",
    "ftp://files.test/x",
    "data:text/html,hi",
    "shop.test",
  ])("rejects the link %s", async (url) => {
    await as(c.db, c.users.alice);
    expect(
      await fails(
        c.db,
        "insert into item_links (item_id, url) values ($1, $2)",
        [c.items.scarf, url],
      ),
    ).toMatch(/check constraint/i);
  });

  it("accepts http and https links", async () => {
    await as(c.db, c.users.alice);
    await addLink("http://shop.test/a");
    await addLink("HTTPS://shop.test/b");
    expect(await count(c.db, "select 1 from item_links")).toBe(2);
  });

  it("rejects bad categories, long titles and negative prices", async () => {
    await as(c.db, c.users.alice);
    const ins = (cat: string, title: string, price: number | null) =>
      fails(
        c.db,
        `insert into items (circle_id, owner_id, category, title, price_cents) values ($1,$2,$3,$4,$5)`,
        [c.circleId, c.users.alice, cat, title, price],
      );
    expect(await ins("toys", "x", null)).toMatch(
      /invalid input value for enum/,
    );
    expect(await ins("want", "x".repeat(121), null)).toMatch(
      /check constraint/i,
    );
    expect(await ins("want", "ok", -1)).toMatch(/check constraint/i);
    expect(await ins("want", "ok", 4999)).toBeNull();
  });

  it("other members can read items and links but not change them", async () => {
    await as(c.db, c.users.alice);
    await addLink("https://shop.test/a");

    await as(c.db, c.users.cara);
    expect(await count(c.db, "select 1 from items")).toBe(3);
    expect(await count(c.db, "select 1 from item_links")).toBe(1);

    expect(
      await affected(c.db, "update items set title = 'hacked' where id = $1", [
        c.items.scarf,
      ]),
    ).toBe(0);
    expect(
      await affected(c.db, "delete from items where id = $1", [c.items.scarf]),
    ).toBe(0);
    expect(await affected(c.db, "delete from item_links")).toBe(0);
    expect(
      await affected(c.db, "update item_links set url = 'https://evil.test'"),
    ).toBe(0);
    expect(
      await fails(
        c.db,
        "insert into item_links (item_id, url) values ($1, 'https://evil.test')",
        [c.items.scarf],
      ),
    ).toMatch(/row-level security/i);
  });

  it("a member cannot add items to someone else's list", async () => {
    await as(c.db, c.users.cara);
    expect(
      await fails(
        c.db,
        `insert into items (circle_id, owner_id, category, title) values ($1,$2,'want','sneaky')`,
        [c.circleId, c.users.alice],
      ),
    ).toMatch(/row-level security/i);
  });

  it("an outsider cannot add items to the circle", async () => {
    await as(c.db, c.users.eve);
    expect(
      await fails(
        c.db,
        `insert into items (circle_id, owner_id, category, title) values ($1,$2,'want','x')`,
        [c.circleId, c.users.eve],
      ),
    ).not.toBeNull();
  });

  it("the owner can edit their item but cannot move it to another owner or circle", async () => {
    await as(c.db, c.users.alice);
    expect(
      await affected(
        c.db,
        "update items set title = 'Green scarf' where id = $1",
        [c.items.scarf],
      ),
    ).toBe(1);
    expect(
      await fails(c.db, "update items set owner_id = $1 where id = $2", [
        c.users.bob,
        c.items.scarf,
      ]),
    ).toMatch(/permission denied/i);
    expect(
      await fails(
        c.db,
        "update items set circle_id = gen_random_uuid() where id = $1",
        [c.items.scarf],
      ),
    ).toMatch(/permission denied/i);
  });

  it("adding an item logs a feed entry that its author does not see", async () => {
    await as(c.db, c.users.cara);
    expect(
      await count(
        c.db,
        "select 1 from activity where type = 'item_added' and actor_id = $1",
        [c.users.alice],
      ),
    ).toBe(2);
    await as(c.db, c.users.alice);
    expect(
      await count(
        c.db,
        "select 1 from activity where type = 'item_added' and actor_id = $1",
        [c.users.alice],
      ),
    ).toBe(0);
    expect(
      await count(
        c.db,
        "select 1 from activity where type = 'item_added' and actor_id = $1",
        [c.users.bob],
      ),
    ).toBe(1);
  });
});
