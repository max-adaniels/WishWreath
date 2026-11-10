// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { as, asAnon, count, fails, rows, setup, type Ctx } from "./harness";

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

type Link = { url: string; label?: string };

const save = (opts: {
  item?: string | null;
  circle?: string;
  category?: string;
  title?: string;
  note?: string | null;
  price?: number | null;
  links?: Link[];
}) =>
  c.db.query<{ save_wish: string }>(
    "select save_wish($1, $2, $3, $4, $5, $6, $7::jsonb)",
    [
      opts.circle ?? c.circleId,
      opts.item ?? null,
      opts.category ?? "want",
      opts.title ?? "Noise-cancelling headphones",
      opts.note ?? null,
      opts.price ?? null,
      JSON.stringify(opts.links ?? []),
    ],
  );

const trySave = (opts: Parameters<typeof save>[0]) =>
  fails(c.db, "select save_wish($1, $2, $3, $4, $5, $6, $7::jsonb)", [
    opts.circle ?? c.circleId,
    opts.item ?? null,
    opts.category ?? "want",
    opts.title ?? "A thing",
    opts.note ?? null,
    opts.price ?? null,
    JSON.stringify(opts.links ?? []),
  ]);

describe("save_wish: creating", () => {
  it("creates an item owned by the caller, with its links in order", async () => {
    await as(c.db, c.users.cara);
    const r = await save({
      title: "  Headphones ",
      category: "want",
      note: " Black, please ",
      price: 249900,
      links: [
        { url: "https://shop-a.test/x", label: "Shop A" },
        { url: "http://shop-b.test/y" },
      ],
    });
    const id = r.rows[0].save_wish;

    const item = await rows<{
      owner_id: string;
      title: string;
      note: string;
      price_cents: number;
    }>(
      c.db,
      "select owner_id, title, note, price_cents from items where id = $1",
      [id],
    );
    expect(item).toEqual([
      {
        owner_id: c.users.cara,
        title: "Headphones",
        note: "Black, please",
        price_cents: 249900,
      },
    ]);

    const links = await rows<{
      url: string;
      label: string | null;
      position: number;
    }>(
      c.db,
      "select url, label, position from item_links where item_id = $1 order by position",
      [id],
    );
    expect(links).toEqual([
      { url: "https://shop-a.test/x", label: "Shop A", position: 0 },
      { url: "http://shop-b.test/y", label: null, position: 1 },
    ]);
  });

  it("works for each of the four categories and rejects anything else", async () => {
    await as(c.db, c.users.cara);
    for (const category of ["want", "need", "wear", "read"]) {
      expect(await trySave({ category })).toBeNull();
    }
    expect(await trySave({ category: "toys" })).toMatch(
      /invalid input value for enum/,
    );
  });

  it("an empty note is stored as null", async () => {
    await as(c.db, c.users.cara);
    const id = (await save({ note: "   " })).rows[0].save_wish;
    const r = await rows<{ note: string | null }>(
      c.db,
      "select note from items where id = $1",
      [id],
    );
    expect(r[0].note).toBeNull();
  });

  it("logs a feed entry that the author does not see but others do", async () => {
    await as(c.db, c.users.cara);
    await save({ title: "Scarf" });
    expect(
      await count(
        c.db,
        "select 1 from activity where type = 'item_added' and item_title = 'Scarf'",
      ),
    ).toBe(0);
    await as(c.db, c.users.bob);
    expect(
      await count(
        c.db,
        "select 1 from activity where type = 'item_added' and item_title = 'Scarf'",
      ),
    ).toBe(1);
  });
});

describe("save_wish: rules", () => {
  it("rejects a sixth link and saves nothing at all", async () => {
    await as(c.db, c.users.cara);
    const links = Array.from({ length: 6 }, (_, i) => ({
      url: `https://shop.test/${i}`,
    }));
    expect(await trySave({ title: "Six links", links })).toMatch(
      /at most 5 links/,
    );
    expect(
      await count(c.db, "select 1 from items where title = 'Six links'"),
    ).toBe(0);
  });

  it.each([
    "javascript:alert(1)",
    "ftp://files.test/a",
    "data:text/html,hi",
    "not a url",
    "",
  ])("rejects the link %j and saves nothing", async (url) => {
    await as(c.db, c.users.cara);
    expect(await trySave({ title: "Bad link", links: [{ url }] })).toMatch(
      /check constraint|null value/i,
    );
    expect(
      await count(c.db, "select 1 from items where title = 'Bad link'"),
    ).toBe(0);
  });

  it("rejects a blank title, an over-long title and a negative price", async () => {
    await as(c.db, c.users.cara);
    expect(await trySave({ title: "   " })).toMatch(/check constraint/i);
    expect(await trySave({ title: "x".repeat(121) })).toMatch(
      /check constraint/i,
    );
    expect(await trySave({ price: -1 })).toMatch(/check constraint/i);
  });

  it("rejects a note over 500 characters and a label over 40", async () => {
    await as(c.db, c.users.cara);
    expect(await trySave({ note: "x".repeat(501) })).toMatch(
      /check constraint/i,
    );
    expect(
      await trySave({
        links: [{ url: "https://a.test", label: "x".repeat(41) }],
      }),
    ).toMatch(/check constraint/i);
  });
});

describe("save_wish: who may use it", () => {
  it("a non-member cannot add to the circle", async () => {
    await as(c.db, c.users.eve);
    expect(await trySave({ title: "Sneaky" })).toMatch(/row-level security/i);
  });

  it("an anonymous visitor cannot call it", async () => {
    await asAnon(c.db);
    expect(await trySave({})).toMatch(/permission denied/i);
  });

  it("members cannot edit someone else's item", async () => {
    await as(c.db, c.users.cara);
    expect(await trySave({ item: c.items.scarf, title: "Hacked" })).toMatch(
      /not allowed/,
    );
    await as(c.db, null);
    const r = await rows<{ title: string }>(
      c.db,
      "select title from items where id = $1",
      [c.items.scarf],
    );
    expect(r[0].title).toBe("Blue wool scarf");
  });

  it("a user cannot file an item under a circle they are not in", async () => {
    await as(c.db, c.users.eve);
    expect(await trySave({ circle: c.circleId })).not.toBeNull();
  });
});

describe("save_wish: editing", () => {
  it("replaces the item's links and fields", async () => {
    await as(c.db, c.users.alice);
    await save({
      item: c.items.scarf,
      title: "Green scarf",
      category: "wear",
      links: [{ url: "https://new.test/a", label: "New" }],
    });
    const r = await rows<{ title: string }>(
      c.db,
      "select title from items where id = $1",
      [c.items.scarf],
    );
    expect(r[0].title).toBe("Green scarf");
    const links = await rows<{ url: string }>(
      c.db,
      "select url from item_links where item_id = $1",
      [c.items.scarf],
    );
    expect(links).toEqual([{ url: "https://new.test/a" }]);
  });

  it("a failed edit leaves the old links in place", async () => {
    await as(c.db, c.users.alice);
    await save({
      item: c.items.scarf,
      links: [{ url: "https://keep.test/1" }],
    });
    const bad = Array.from({ length: 6 }, (_, i) => ({
      url: `https://x.test/${i}`,
    }));
    expect(await trySave({ item: c.items.scarf, links: bad })).toMatch(
      /at most 5 links/,
    );
    const links = await rows<{ url: string }>(
      c.db,
      "select url from item_links where item_id = $1",
      [c.items.scarf],
    );
    expect(links).toEqual([{ url: "https://keep.test/1" }]);
  });

  it("removing every link works", async () => {
    await as(c.db, c.users.alice);
    await save({ item: c.items.scarf, links: [{ url: "https://a.test" }] });
    await save({ item: c.items.scarf, links: [] });
    expect(
      await count(c.db, "select 1 from item_links where item_id = $1", [
        c.items.scarf,
      ]),
    ).toBe(0);
  });

  it("an item cannot be moved to another circle through the function", async () => {
    await as(c.db, c.users.alice);
    const [{ create_circle: other }] = await rows<{ create_circle: string }>(
      c.db,
      "select create_circle('Other')",
    );
    expect(await trySave({ item: c.items.scarf, circle: other })).toMatch(
      /not allowed/,
    );
  });
});

describe("wish lists and the purchase secrecy rule", () => {
  it("a member's own list never shows purchases, even after someone buys", async () => {
    await as(c.db, c.users.bob);
    await c.db.query("select mark_bought($1)", [c.items.scarf]);

    await as(c.db, c.users.alice);
    const own = await rows(
      c.db,
      `select i.id, i.title, (select count(*) from item_links l where l.item_id = i.id) as links
       from items i where i.owner_id = $1`,
      [c.users.alice],
    );
    expect(own.length).toBe(2);
    expect(await count(c.db, "select * from purchases")).toBe(0);
  });
});
