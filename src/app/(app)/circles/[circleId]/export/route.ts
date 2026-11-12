import { NextResponse } from "next/server";
import {
  backupFileName,
  buildCircleBackup,
  type BackupInput,
} from "@/lib/circles/backup";
import { idSchema } from "@/lib/circles/validation";
import { needsSecondStep } from "@/lib/mfa/second-step";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Downloads a JSON copy of one Circle. Only the Circle's owner may do this. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ circleId: string }> },
) {
  const { circleId } = await params;
  if (!idSchema.safeParse(circleId).success) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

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

  // Row-level security gives non-members nothing; the owner check below is for everyone else.
  const { data: circle } = await supabase
    .from("circles")
    .select("id, name, owner_id")
    .eq("id", circleId)
    .maybeSingle();
  if (!circle)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (circle.owner_id !== user.id) {
    return NextResponse.json(
      { error: "Only the Circle owner can download a backup" },
      { status: 403 },
    );
  }

  const [members, items, purchases] = await Promise.all([
    supabase
      .from("circle_members")
      .select("user_id, role, joined_at, profiles(display_name)")
      .eq("circle_id", circleId)
      .order("joined_at"),
    supabase
      .from("items")
      .select(
        "id, owner_id, category, title, note, price_cents, created_at, item_links(url, label, position)",
      )
      .eq("circle_id", circleId)
      .order("created_at"),
    // The database already hides marks on the owner's own wishes; buildCircleBackup drops them
    // again so the file can never contain one.
    supabase
      .from("purchases")
      .select("item_id, buyer_name, purchased_at")
      .eq("circle_id", circleId),
  ]);

  const body = buildCircleBackup({
    circleName: circle.name,
    ownerId: user.id,
    members: (members.data ?? []) as unknown as BackupInput["members"],
    items: (items.data ?? []) as unknown as BackupInput["items"],
    purchases: (purchases.data ?? []) as unknown as BackupInput["purchases"],
  });

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${backupFileName(circle.name)}"`,
      "Cache-Control": "no-store",
    },
  });
}
