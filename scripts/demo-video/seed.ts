/**
 * Seeds the made-up demo family into a LOCAL Supabase stack for recording the demo video.
 * Run after `npx supabase db reset` (it expects an empty database):
 *
 *   node scripts/demo-video/seed.ts
 *
 * Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the environment and refuses any URL
 * that is not 127.0.0.1 or localhost, so it can never touch the hosted project.
 */
import { createClient } from "@supabase/supabase-js";
import { DEMO_FAMILY, type MemberKey } from "./family.ts";
import { assertLocalSupabase } from "./guard.ts";

const url = process.env.SUPABASE_URL ?? "";
assertLocalSupabase(url);
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");

const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function check<T>(
  r: { data: T; error: { message: string } | null },
  what: string,
): NonNullable<T> {
  ok(r, what);
  if (r.data == null) throw new Error(`${what}: no data returned`);
  return r.data;
}

function ok(r: { error: { message: string } | null }, what: string): void {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
}

const ids = {} as Record<MemberKey, string>;
for (const u of DEMO_FAMILY.users) {
  const { data, error } = await db.auth.admin.createUser({
    email: u.email,
    password: u.password,
    email_confirm: true,
    user_metadata: { display_name: u.displayName },
  });
  if (error || !data.user) {
    throw new Error(`create user ${u.key}: ${error?.message ?? "no user"}`);
  }
  ids[u.key] = data.user.id;
}

const circle = check(
  await db
    .from("circles")
    .insert({ name: DEMO_FAMILY.circleName, owner_id: ids.mum })
    .select("id")
    .single(),
  "create circle",
);

ok(
  await db.from("circle_members").insert(
    DEMO_FAMILY.users.map((u) => ({
      circle_id: circle.id,
      user_id: ids[u.key],
      role: u.key === "mum" ? "owner" : "member",
    })),
  ),
  "add members",
);

const itemIds = new Map<string, string>();
for (const [i, w] of DEMO_FAMILY.wishes.entries()) {
  const item = check(
    await db
      .from("items")
      .insert({
        circle_id: circle.id,
        owner_id: ids[w.owner],
        category: w.category,
        title: w.title,
        note: w.note ?? null,
        price_cents: w.priceCents ?? null,
        sort_order: i,
      })
      .select("id")
      .single(),
    `add wish ${w.key}`,
  );
  itemIds.set(w.key, item.id);
  if (w.links.length > 0) {
    ok(
      await db.from("item_links").insert(
        w.links.map((l, position) => ({
          item_id: item.id,
          url: l.url,
          label: l.label ?? null,
          position,
        })),
      ),
      `add links for ${w.key}`,
    );
  }
}

const nameOf = (k: MemberKey) =>
  DEMO_FAMILY.users.find((u) => u.key === k)!.displayName;
ok(
  await db.from("purchases").insert(
    DEMO_FAMILY.purchases.map((p) => ({
      item_id: itemIds.get(p.wish)!,
      circle_id: circle.id,
      buyer_id: ids[p.buyer],
      buyer_name: nameOf(p.buyer),
    })),
  ),
  "add purchases",
);

console.log(
  `seeded ${DEMO_FAMILY.users.length} users, 1 circle, ${DEMO_FAMILY.wishes.length} wishes, ${DEMO_FAMILY.purchases.length} purchases`,
);
