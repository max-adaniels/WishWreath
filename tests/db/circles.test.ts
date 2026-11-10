// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { affected, as, count, fails, rows, setup, type Ctx } from "./harness";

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

describe("circles and membership", () => {
  it("only verified users can create a circle", async () => {
    await as(c.db, c.users.dan);
    expect(await fails(c.db, "select create_circle('My Circle')")).toMatch(
      /not allowed/,
    );
    await as(c.db, c.users.frank);
    expect(await fails(c.db, "select create_circle('My Circle')")).toBeNull();
  });

  it("a user can own at most 10 circles", async () => {
    await as(c.db, c.users.frank);
    for (let i = 1; i <= 10; i++)
      await c.db.query("select create_circle($1)", [`Circle ${i}`]);
    expect(await fails(c.db, "select create_circle('One too many')")).toMatch(
      /circle limit/,
    );
  });

  it("circles and memberships cannot be inserted directly", async () => {
    await as(c.db, c.users.frank);
    expect(
      await fails(
        c.db,
        "insert into circles (name, owner_id) values ('Sneaky', $1)",
        [c.users.frank],
      ),
    ).toMatch(/permission denied/i);
    expect(
      await fails(
        c.db,
        "insert into circle_members (circle_id, user_id) values ($1, $2)",
        [c.circleId, c.users.frank],
      ),
    ).toMatch(/permission denied/i);
  });

  it("only the owner can rename or delete the circle, and owner_id cannot change", async () => {
    await as(c.db, c.users.bob);
    expect(await affected(c.db, "update circles set name = 'Hacked'")).toBe(0);
    expect(await affected(c.db, "delete from circles")).toBe(0);

    await as(c.db, c.users.alice);
    expect(await affected(c.db, "update circles set name = 'Smith Clan'")).toBe(
      1,
    );
    expect(
      await fails(c.db, "update circles set owner_id = $1", [c.users.bob]),
    ).toMatch(/permission denied/i);
  });

  it("deleting a circle removes everything in it without errors", async () => {
    await as(c.db, c.users.alice);
    expect(await affected(c.db, "delete from circles")).toBe(1);
    await as(c.db, null);
    for (const t of ["circle_members", "items", "circle_invites", "activity"]) {
      expect(await count(c.db, `select 1 from ${t}`)).toBe(0);
    }
  });

  it("a member cannot remove another member; the owner can, and the member's items go with them", async () => {
    await as(c.db, c.users.cara);
    expect(
      await affected(c.db, "delete from circle_members where user_id = $1", [
        c.users.bob,
      ]),
    ).toBe(0);

    await as(c.db, c.users.alice);
    expect(
      await affected(c.db, "delete from circle_members where user_id = $1", [
        c.users.bob,
      ]),
    ).toBe(1);
    expect(
      await count(c.db, "select 1 from items where owner_id = $1", [
        c.users.bob,
      ]),
    ).toBe(0);
    expect(
      await count(
        c.db,
        "select 1 from activity where type = 'member_left' and actor_id = $1",
        [c.users.bob],
      ),
    ).toBe(1);

    await as(c.db, c.users.bob);
    expect(await count(c.db, "select 1 from circles")).toBe(0);
    expect(await count(c.db, "select 1 from items")).toBe(0);
  });

  it("a member can leave; purchases they made stay on other people's items", async () => {
    await as(c.db, c.users.bob);
    await c.db.query("select mark_bought($1)", [c.items.scarf]);
    expect(
      await affected(c.db, "delete from circle_members where user_id = $1", [
        c.users.bob,
      ]),
    ).toBe(1);

    await as(c.db, c.users.cara);
    const r = await rows<{ buyer_name: string }>(
      c.db,
      "select buyer_name from purchases",
    );
    expect(r).toEqual([{ buyer_name: "Bob" }]);
    expect(
      await count(c.db, "select 1 from items where owner_id = $1", [
        c.users.bob,
      ]),
    ).toBe(0);
  });

  it("the owner cannot leave or be removed", async () => {
    await as(c.db, c.users.alice);
    expect(
      await affected(c.db, "delete from circle_members where user_id = $1", [
        c.users.alice,
      ]),
    ).toBe(0);
    await as(c.db, c.users.bob);
    expect(
      await affected(c.db, "delete from circle_members where user_id = $1", [
        c.users.alice,
      ]),
    ).toBe(0);
  });

  it("members can see each other's names but not outsiders'", async () => {
    await as(c.db, c.users.alice);
    expect(await count(c.db, "select 1 from profiles")).toBe(3);
    await as(c.db, c.users.eve);
    expect(await count(c.db, "select 1 from profiles")).toBe(1);
  });

  it("a user can edit their own name only", async () => {
    await as(c.db, c.users.bob);
    expect(
      await affected(
        c.db,
        "update profiles set display_name = 'Robert' where id = $1",
        [c.users.bob],
      ),
    ).toBe(1);
    expect(
      await affected(
        c.db,
        "update profiles set display_name = 'X' where id = $1",
        [c.users.cara],
      ),
    ).toBe(0);
  });

  it("deleting a normal member's account cascades cleanly and anonymises their purchases", async () => {
    await as(c.db, c.users.bob);
    await c.db.query("select mark_bought($1)", [c.items.scarf]);
    await as(c.db, null);
    await c.db.query("delete from auth.users where id = $1", [c.users.bob]);
    expect(
      await count(c.db, "select 1 from profiles where id = $1", [c.users.bob]),
    ).toBe(0);
    expect(
      await count(c.db, "select 1 from items where owner_id = $1", [
        c.users.bob,
      ]),
    ).toBe(0);
    const p = await rows<{ buyer_id: string | null }>(
      c.db,
      "select buyer_id from purchases",
    );
    expect(p).toEqual([{ buyer_id: null }]);
  });

  it("deleting an owner's account is blocked while they still own a circle", async () => {
    await as(c.db, null);
    expect(
      await fails(c.db, "delete from auth.users where id = $1", [
        c.users.alice,
      ]),
    ).toMatch(/foreign key/i);
  });
});

describe("DELETE ... RETURNING as the app uses it", () => {
  it("a leaving member still gets their deleted row back", async () => {
    await as(c.db, c.users.bob);
    const r = await rows(
      c.db,
      "delete from circle_members where circle_id = $1 and user_id = $2 returning user_id",
      [c.circleId, c.users.bob],
    );
    expect(r.length).toBe(1);
  });

  it("the owner deleting the circle gets the deleted row back", async () => {
    await as(c.db, c.users.alice);
    const r = await rows(
      c.db,
      "delete from circles where id = $1 returning id",
      [c.circleId],
    );
    expect(r.length).toBe(1);
  });
});
