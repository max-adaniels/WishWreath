// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { as, count, rows, setup, sha256, type Ctx } from "./harness";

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

const buy = async (who: string, item: string) => {
  await as(c.db, who);
  await c.db.query("select mark_bought($1)", [item]);
};
const unbuy = async (who: string, item: string) => {
  await as(c.db, who);
  await c.db.query("select unmark_bought($1)", [item]);
};
const outbox = async () => {
  await as(c.db, null);
  return rows<{ user_id: string; sent_at: string | null }>(
    c.db,
    "select user_id, sent_at from notification_outbox order by id",
  );
};

describe("queued emails when a gift is marked bought", () => {
  it("go to everyone except the recipient and the buyer, including newer members", async () => {
    await as(c.db, c.users.alice);
    await c.db.query(
      "insert into circle_invites (circle_id, token_hash, created_by) values ($1, $2, $3)",
      [c.circleId, sha256("late"), c.users.alice],
    );
    await as(c.db, c.users.eve);
    await c.db.query("select join_circle('late')");

    await buy(c.users.bob, c.items.scarf);
    const ids = (await outbox()).map((r) => r.user_id).sort();
    expect(ids).toEqual([c.users.cara, c.users.eve].sort());
    expect(ids).not.toContain(c.users.alice); // the recipient
    expect(ids).not.toContain(c.users.bob); // the buyer
  });

  it("are cancelled if the buyer undoes the purchase before they are sent", async () => {
    await buy(c.users.bob, c.items.scarf);
    expect((await outbox()).length).toBe(1);
    await unbuy(c.users.bob, c.items.scarf);
    expect((await outbox()).length).toBe(0);
  });

  it("are kept if they were already sent", async () => {
    await buy(c.users.bob, c.items.scarf);
    await as(c.db, null);
    await c.db.exec("update notification_outbox set sent_at = now()");
    await unbuy(c.users.bob, c.items.scarf);
    const left = await outbox();
    expect(left.length).toBe(1);
    expect(left[0].sent_at).not.toBeNull();
  });

  it("are not cancelled by someone who did not buy it", async () => {
    await buy(c.users.bob, c.items.scarf);
    await unbuy(c.users.cara, c.items.scarf);
    expect((await outbox()).length).toBe(1);
  });

  it("only the cancelled item's emails go; other items' emails stay", async () => {
    await buy(c.users.bob, c.items.scarf);
    await buy(c.users.cara, c.items.novel);
    expect((await outbox()).length).toBe(2);
    await unbuy(c.users.bob, c.items.scarf);
    await as(c.db, null); // the outbox is service-only
    const left = await rows<{ item_title: string }>(
      c.db,
      `select a.item_title from notification_outbox o join activity a on a.id = o.activity_id`,
    );
    expect(left).toEqual([{ item_title: "A good novel" }]);
  });

  it("buying again after an undo queues a fresh email", async () => {
    await buy(c.users.bob, c.items.scarf);
    await unbuy(c.users.bob, c.items.scarf);
    await buy(c.users.cara, c.items.scarf);
    const r = await outbox();
    expect(r.map((x) => x.user_id)).toEqual([c.users.bob]);
  });

  it("the recipient still cannot see any of it afterwards", async () => {
    await buy(c.users.bob, c.items.scarf);
    await unbuy(c.users.bob, c.items.scarf);
    await buy(c.users.cara, c.items.scarf);
    await as(c.db, c.users.alice);
    expect(await count(c.db, "select * from purchases")).toBe(0);
    expect(
      await count(
        c.db,
        "select * from activity where type in ('item_bought','item_unbought')",
      ),
    ).toBe(0);
  });
});
