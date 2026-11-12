// @vitest-environment node
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { as, count, rows, setup, type Ctx } from "./harness";

/**
 * Launch load check: one Circle of 33 people with 20 wishes each (about 660 items). The
 * privacy rules must still hold at that size and the queries the pages run must stay quick.
 */
let c: Ctx;
const extra: string[] = [];
const PER_PERSON = 20;

beforeAll(async () => {
  c = await setup();
  await as(c.db, null);
  for (let i = 0; i < 30; i++) {
    const id = randomUUID();
    extra.push(id);
    await c.db.query(
      `insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
       values ($1, $2, now(), $3)`,
      [
        id,
        `member${i}@example.test`,
        JSON.stringify({ display_name: `M${i}` }),
      ],
    );
  }
  // Invites have a use limit; the real owner would make one that allows the whole family.
  await c.db.query("update circle_invites set max_uses = 100");
  for (const id of extra) {
    await as(c.db, id);
    await c.db.query("select join_circle($1)", [c.token]);
  }
  await as(c.db, null);
  // Give every extra member 20 wishes, in bulk.
  await c.db.query(
    `insert into items (circle_id, owner_id, category, title)
     select $1, u, ((array['want','need','wear','read'])[1 + (n % 4)])::item_category, 'Wish ' || n
     from unnest($2::uuid[]) as u, generate_series(1, $3) as n`,
    [c.circleId, extra, PER_PERSON],
  );
}, 120_000);

describe("a full-sized Circle", () => {
  it("has the expected number of people and items", async () => {
    await as(c.db, c.users.bob);
    expect(await count(c.db, "select 1 from circle_members")).toBe(33);
    expect(await count(c.db, "select 1 from items")).toBe(3 + 30 * PER_PERSON);
  });

  it("loads everyone's lists in one quick query", async () => {
    await as(c.db, c.users.bob);
    const started = performance.now();
    const r = await rows(
      c.db,
      `select i.id, i.owner_id, i.category, i.title from items i
       where i.circle_id = $1 order by i.created_at desc`,
      [c.circleId],
    );
    const ms = performance.now() - started;
    expect(r.length).toBe(3 + 30 * PER_PERSON);
    expect(ms).toBeLessThan(2000);
  });

  it("still hides purchases from the person a gift is for, at full size", async () => {
    // Bob buys three of member 0's items and one of Alice's.
    const target = await rows<{ id: string }>(
      c.db,
      "select id from items where owner_id = $1 limit 3",
      [extra[0]],
    );
    await as(c.db, c.users.bob);
    for (const t of target) await c.db.query("select mark_bought($1)", [t.id]);
    await c.db.query("select mark_bought($1)", [c.items.scarf]);

    // The owner of those items sees none of it.
    await as(c.db, extra[0]);
    expect(await count(c.db, "select 1 from purchases")).toBe(1); // only Alice's scarf: not hers
    expect(
      await count(
        c.db,
        "select 1 from purchases where item_id = any($1::uuid[])",
        [target.map((t) => t.id)],
      ),
    ).toBe(0);
    // Alice cannot see the purchase of her own scarf.
    await as(c.db, c.users.alice);
    expect(
      await count(c.db, "select 1 from purchases where item_id = $1", [
        c.items.scarf,
      ]),
    ).toBe(0);
    // Another member sees all four.
    await as(c.db, c.users.cara);
    expect(await count(c.db, "select 1 from purchases")).toBe(4);
  });

  it("answers the purchases query quickly", async () => {
    await as(c.db, c.users.cara);
    const started = performance.now();
    await rows(c.db, "select * from purchases where circle_id = $1", [
      c.circleId,
    ]);
    expect(performance.now() - started).toBeLessThan(2000);
  });
});
