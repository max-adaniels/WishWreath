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

let n = 0;
/** The owner makes an invite that has a code. */
async function makeCode(
  code: string,
  opts: { expires?: string; maxUses?: number } = {},
) {
  await as(c.db, c.users.alice);
  await c.db.query(
    `insert into circle_invites (circle_id, token_hash, created_by, code, expires_at, max_uses)
     values ($1, $2, $3, $4, coalesce($5::timestamptz, now() + interval '7 days'), $6)`,
    [
      c.circleId,
      sha256(`tok-${code}-${n++}`),
      c.users.alice,
      code,
      opts.expires ?? null,
      opts.maxUses ?? 20,
    ],
  );
}

const tryCode = async (who: string, code: string) => {
  await as(c.db, who);
  const r = await rows<{ out_status: string; out_circle: string | null }>(
    c.db,
    "select * from join_circle_by_code($1)",
    [code],
  );
  return r[0];
};

describe("joining by code", () => {
  it("a verified user with a valid code joins the circle", async () => {
    await makeCode("12345678");
    const r = await tryCode(c.users.eve, "12345678");
    expect(r).toEqual({ out_status: "ok", out_circle: c.circleId });

    await as(c.db, c.users.eve);
    expect(await count(c.db, "select 1 from circles")).toBe(1);
  });

  it("joining counts a use and logs a feed entry", async () => {
    await makeCode("12345678");
    await tryCode(c.users.eve, "12345678");
    await as(c.db, c.users.alice);
    const u = await rows<{ use_count: number }>(
      c.db,
      "select use_count from circle_invites where code = '12345678'",
    );
    expect(u[0].use_count).toBe(1);
    expect(
      await count(
        c.db,
        "select 1 from activity where type = 'member_joined' and actor_id = $1",
        [c.users.eve],
      ),
    ).toBe(1);
  });

  it("accepts the code with spaces or dashes, as people type it", async () => {
    await makeCode("12345678");
    expect((await tryCode(c.users.eve, "1234 5678")).out_status).toBe("ok");
    expect((await tryCode(c.users.frank, " 1234-5678 ")).out_status).toBe("ok");
  });

  it("an existing member typing the code gets in without using it up", async () => {
    await makeCode("12345678");
    const r = await tryCode(c.users.bob, "12345678");
    expect(r.out_status).toBe("ok");
    await as(c.db, c.users.alice);
    const u = await rows<{ use_count: number }>(
      c.db,
      "select use_count from circle_invites where code = '12345678'",
    );
    expect(u[0].use_count).toBe(0);
  });

  it.each([
    ["an unknown code", async () => "00000000"],
    [
      "an expired code",
      async () => {
        await makeCode("22222222", { expires: "2000-01-01T00:00:00Z" });
        return "22222222";
      },
    ],
    [
      "a revoked code",
      async () => {
        await makeCode("33333333");
        await c.db.query(
          "update circle_invites set revoked_at = now() where code = '33333333'",
        );
        return "33333333";
      },
    ],
    ["a code of the wrong length", async () => "1234"],
    ["letters", async () => "abcdefgh"],
    ["an empty code", async () => ""],
  ])("%s is refused with the same answer", async (_label, prepare) => {
    const code = await prepare();
    const r = await tryCode(c.users.eve, code);
    expect(r).toEqual({ out_status: "invalid", out_circle: null });
    await as(c.db, c.users.eve);
    expect(await count(c.db, "select 1 from circles")).toBe(0);
  });

  it("a code that has been used up stops working", async () => {
    await makeCode("44444444", { maxUses: 1 });
    expect((await tryCode(c.users.eve, "44444444")).out_status).toBe("ok");
    expect((await tryCode(c.users.frank, "44444444")).out_status).toBe(
      "invalid",
    );
  });

  it("an unverified email cannot try codes", async () => {
    await makeCode("12345678");
    await as(c.db, c.users.dan);
    expect(
      await fails(c.db, "select * from join_circle_by_code('12345678')"),
    ).toMatch(/not allowed/);
  });

  it("a signed-out visitor cannot call it", async () => {
    await asAnon(c.db);
    expect(
      await fails(c.db, "select * from join_circle_by_code('12345678')"),
    ).toMatch(/permission denied/i);
  });
});

describe("guessing is limited", () => {
  it("allows ten wrong tries an hour, then refuses even the right code", async () => {
    await makeCode("12345678");
    for (let i = 0; i < 10; i++) {
      expect((await tryCode(c.users.eve, `0000000${i}`)).out_status).toBe(
        "invalid",
      );
    }
    expect((await tryCode(c.users.eve, "12345678")).out_status).toBe(
      "too_many",
    );
    await as(c.db, c.users.eve);
    expect(await count(c.db, "select 1 from circles")).toBe(0);
  });

  it("wrong tries are really saved (the attempt is not rolled back)", async () => {
    await tryCode(c.users.eve, "00000001");
    await tryCode(c.users.eve, "00000002");
    await as(c.db, null);
    expect(
      await count(c.db, "select 1 from join_attempts where user_id = $1", [
        c.users.eve,
      ]),
    ).toBe(2);
  });

  it("the limit is per person: one person's guesses don't lock out another", async () => {
    await makeCode("12345678");
    for (let i = 0; i < 10; i++) await tryCode(c.users.eve, `0000000${i}`);
    expect((await tryCode(c.users.eve, "12345678")).out_status).toBe(
      "too_many",
    );
    expect((await tryCode(c.users.frank, "12345678")).out_status).toBe("ok");
  });

  it("right codes do not count against the limit", async () => {
    await makeCode("12345678");
    await tryCode(c.users.eve, "12345678");
    await as(c.db, null);
    expect(
      await count(c.db, "select 1 from join_attempts where user_id = $1", [
        c.users.eve,
      ]),
    ).toBe(0);
  });

  it("tries older than an hour no longer count", async () => {
    await makeCode("12345678");
    for (let i = 0; i < 10; i++) await tryCode(c.users.eve, `0000000${i}`);
    await as(c.db, null);
    await c.db.exec(
      "update join_attempts set attempted_at = now() - interval '2 hours'",
    );
    expect((await tryCode(c.users.eve, "12345678")).out_status).toBe("ok");
  });

  it("clients cannot read or edit the attempts table", async () => {
    await tryCode(c.users.eve, "00000001");
    await as(c.db, c.users.eve);
    expect(await fails(c.db, "select * from join_attempts")).toMatch(
      /permission denied/i,
    );
    expect(await fails(c.db, "delete from join_attempts")).toMatch(
      /permission denied/i,
    );
    expect(
      await fails(c.db, "insert into join_attempts (user_id) values ($1)", [
        c.users.eve,
      ]),
    ).toMatch(/permission denied/i);
  });
});

describe("codes on invites", () => {
  it("must be exactly eight digits", async () => {
    await as(c.db, c.users.alice);
    for (const bad of ["1234567", "123456789", "abcdefgh", "1234 567"]) {
      expect(
        await fails(
          c.db,
          "insert into circle_invites (circle_id, token_hash, created_by, code) values ($1, $2, $3, $4)",
          [c.circleId, sha256(bad), c.users.alice, bad],
        ),
      ).toMatch(/check constraint/i);
    }
  });

  it("two invites cannot share a code", async () => {
    await makeCode("12345678");
    expect(
      await fails(
        c.db,
        "insert into circle_invites (circle_id, token_hash, created_by, code) values ($1, $2, $3, '12345678')",
        [c.circleId, sha256("other"), c.users.alice],
      ),
    ).toMatch(/duplicate key/i);
  });

  it("older invites without a code still work as links", async () => {
    await as(c.db, c.users.eve);
    expect(
      await count(c.db, "select * from invite_preview($1)", [c.token]),
    ).toBe(1);
  });

  it("only the owner can see codes", async () => {
    await makeCode("12345678");
    await as(c.db, c.users.bob);
    expect(await count(c.db, "select code from circle_invites")).toBe(0);
    await as(c.db, c.users.alice);
    expect(
      (
        await rows<{ code: string }>(
          c.db,
          "select code from circle_invites where code is not null",
        )
      )[0].code,
    ).toBe("12345678");
  });

  it("the owner cannot change a code or its use count afterwards", async () => {
    await makeCode("12345678");
    await as(c.db, c.users.alice);
    expect(
      await fails(c.db, "update circle_invites set code = '87654321'"),
    ).toMatch(/permission denied/i);
    expect(
      await fails(c.db, "update circle_invites set use_count = 0"),
    ).toMatch(/permission denied/i);
  });

  it("a revoked code stops working at once", async () => {
    await makeCode("12345678");
    await as(c.db, c.users.alice);
    await c.db.query(
      "update circle_invites set revoked_at = now() where code = '12345678'",
    );
    expect((await tryCode(c.users.eve, "12345678")).out_status).toBe("invalid");
  });
});
