import { NextResponse } from "next/server";
import { buildExport, type ExportInput } from "@/lib/account/export";
import { needsSecondStep } from "@/lib/mfa/second-step";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Downloads the signed-in person's own data as a JSON file. */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "Please sign in" }, { status: 401 });

  // Two-factor users must have entered their code before downloading anything.
  const { data: level } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (needsSecondStep(user.factors, level?.currentLevel)) {
    return NextResponse.json(
      { error: "Enter your two-factor code first" },
      { status: 401 },
    );
  }

  // Everything below is filtered to this person, and row-level security applies as well.
  const [profile, memberships, items, purchases] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, email_pref, created_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("circle_members")
      .select("role, joined_at, circles(name)")
      .eq("user_id", user.id),
    supabase
      .from("items")
      .select(
        "category, title, note, price_cents, created_at, circle:circles(name), item_links(url, label, position)",
      )
      .eq("owner_id", user.id),
    supabase
      .from("purchases")
      .select("purchased_at, item:items(title)")
      .eq("buyer_id", user.id),
  ]);

  const body = buildExport({
    email: user.email ?? null,
    profile: profile.data as ExportInput["profile"],
    memberships: (memberships.data ??
      []) as unknown as ExportInput["memberships"],
    items: (items.data ?? []) as unknown as ExportInput["items"],
    purchases: (purchases.data ?? []) as unknown as ExportInput["purchases"],
  });

  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="wishwreath-data-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
