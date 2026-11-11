import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { createHash, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");

export const sha256 = (s: string) =>
  createHash("sha256").update(s).digest("hex");

/** Fresh in-memory Postgres with the Supabase shim and every migration applied. */
export async function createDb(): Promise<PGlite> {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(readFileSync(path.join(__dirname, "auth-shim.sql"), "utf8"));
  const dir = path.join(root, "supabase", "migrations");
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    await db.exec(readFileSync(path.join(dir, file), "utf8"));
  }
  return db;
}

/** Act as a signed-in user (RLS applies), or as the service role/superuser when userId is null. */
export async function as(db: PGlite, userId: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [
    userId ?? "",
  ]);
  // Plain sign-ins carry no assurance level; two-factor tests use asLevel() below.
  await db.query("select set_config('request.jwt.claims', '', false)");
  if (userId) await db.exec("set role authenticated");
}

/** Act as a user whose session is at a given assurance level: "aal1" (password only) or "aal2" (plus code). */
export async function asLevel(
  db: PGlite,
  userId: string,
  level: "aal1" | "aal2",
) {
  await as(db, userId);
  await db.query("select set_config('request.jwt.claims', $1, false)", [
    JSON.stringify({ sub: userId, aal: level }),
  ]);
}

/** Anonymous visitor: authenticated role, but no user id in the token. */
export async function asAnon(db: PGlite) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', '', false)");
  await db.exec("set role anon");
}

/** Runs a statement that should fail; returns the error message, or null if it succeeded. */
export async function fails(
  db: PGlite,
  sql: string,
  params: unknown[] = [],
): Promise<string | null> {
  await db.exec("savepoint probe");
  try {
    await db.query(sql, params);
    await db.exec("release savepoint probe");
    return null;
  } catch (e) {
    await db.exec("rollback to savepoint probe");
    return e instanceof Error ? e.message : String(e);
  }
}

export async function rows<T = Record<string, unknown>>(
  db: PGlite,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  return (await db.query<T>(sql, params)).rows;
}

export async function count(db: PGlite, sql: string, params: unknown[] = []) {
  return (await rows(db, sql, params)).length;
}

/** Number of rows an UPDATE/DELETE actually changed (RLS hides rows instead of raising errors). */
export async function affected(
  db: PGlite,
  sql: string,
  params: unknown[] = [],
): Promise<number> {
  return (await db.query(sql, params)).affectedRows ?? 0;
}

export type Ctx = Awaited<ReturnType<typeof setup>>;

/**
 * Seeds: alice (circle owner), bob and cara (members), dan (unverified email),
 * eve and frank (verified, not in the circle). Items: alice has a scarf and a novel, bob has boots.
 */
export async function setup() {
  const db = await createDb();
  const users = {
    alice: randomUUID(),
    bob: randomUUID(),
    cara: randomUUID(),
    dan: randomUUID(),
    eve: randomUUID(),
    frank: randomUUID(),
  };
  await as(db, null);
  for (const [name, id] of Object.entries(users)) {
    await db.query(
      `insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
       values ($1, $2, $3, $4)`,
      [
        id,
        `${name}@example.test`,
        name === "dan" ? null : new Date().toISOString(),
        JSON.stringify({ display_name: name[0].toUpperCase() + name.slice(1) }),
      ],
    );
  }

  await as(db, users.alice);
  const [{ create_circle: circleId }] = await rows<{ create_circle: string }>(
    db,
    "select create_circle('Smith Family')",
  );
  const token = "valid-token-" + randomUUID();
  await db.query(
    `insert into circle_invites (circle_id, token_hash, created_by) values ($1, $2, $3)`,
    [circleId, sha256(token), users.alice],
  );
  for (const who of [users.bob, users.cara]) {
    await as(db, who);
    await db.query("select join_circle($1)", [token]);
  }

  const items: Record<string, string> = {};
  const add = async (
    owner: string,
    key: string,
    title: string,
    category: string,
  ) => {
    await as(db, owner);
    const r = await rows<{ id: string }>(
      db,
      `insert into items (circle_id, owner_id, category, title)
       values ($1, $2, $3, $4) returning id`,
      [circleId, owner, category, title],
    );
    items[key] = r[0].id;
  };
  await add(users.alice, "scarf", "Blue wool scarf", "wear");
  await add(users.alice, "novel", "A good novel", "read");
  await add(users.bob, "boots", "Hiking boots", "want");
  await as(db, null);

  return { db, users, circleId: circleId as string, items, token };
}
