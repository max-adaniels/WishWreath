import { Check } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LiveRefresh } from "@/components/live/live-refresh";
import { BoughtButton } from "@/components/purchases/bought-button";
import { WishSections } from "@/components/wishes/wish-sections";
import { SESSION_ENDED } from "@/lib/auth/session";
import { idSchema } from "@/lib/circles/validation";
import { formatDate } from "@/lib/format";
import { buyerLabel, canUndo, type Purchase } from "@/lib/purchases/status";
import { createClient } from "@/lib/supabase/server";
import { fetchWishes } from "@/lib/wishes/queries";

export const metadata = { title: "Wish list · Wishwreath" };

export default async function MemberListPage({
  params,
}: {
  params: Promise<{ circleId: string; userId: string }>;
}) {
  const { circleId, userId } = await params;
  if (
    !idSchema.safeParse(circleId).success ||
    !idSchema.safeParse(userId).success
  ) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(SESSION_ENDED);
  if (userId === user.id) redirect(`/circles/${circleId}/my-list`);

  // Non-members get nothing back from either query, so they see a 404.
  const [{ data: circle }, { data: member }] = await Promise.all([
    supabase
      .from("circles")
      .select("id, name")
      .eq("id", circleId)
      .maybeSingle(),
    supabase
      .from("circle_members")
      .select("user_id, profiles(display_name)")
      .eq("circle_id", circleId)
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  if (!circle || !member) notFound();

  const profile = member.profiles as unknown as { display_name: string } | null;
  const name = profile?.display_name ?? "This member";
  const items = await fetchWishes(supabase, circleId, userId);

  // Bought marks. The database hides these from the item's owner, and you are never the owner
  // here (your own list is a different page that never asks for purchases).
  const [{ data: purchaseData }, { data: memberRows }] = await Promise.all([
    supabase
      .from("purchases")
      .select("item_id, buyer_id, buyer_name, purchased_at")
      .eq("circle_id", circleId),
    supabase.from("circle_members").select("user_id").eq("circle_id", circleId),
  ]);
  const purchases = new Map(
    ((purchaseData ?? []) as Purchase[]).map((p) => [p.item_id, p]),
  );
  const currentMembers = new Set(
    (memberRows ?? []).map((m: { user_id: string }) => m.user_id),
  );

  return (
    <div className="mx-auto max-w-[640px]">
      <LiveRefresh circleId={circleId} />
      <p className="text-sm">
        <Link
          href={`/circles/${circleId}`}
          className="font-semibold text-pine underline"
        >
          {circle.name}
        </Link>
      </p>
      <h1 className="mt-2 mb-6 text-[28px] font-semibold leading-[34px]">
        {name}&apos;s list
      </h1>

      {items.length === 0 ? (
        <p className="text-ink-muted">{name} hasn&apos;t added anything yet.</p>
      ) : (
        <WishSections
          items={items}
          emptyText={() => "Nothing here yet."}
          itemStatus={(item) => {
            const p = purchases.get(item.id);
            if (!p) {
              return {
                bought: false,
                status: <p className="text-ink-muted">Available</p>,
              };
            }
            return {
              bought: true,
              status: (
                <p className="flex items-center gap-1 font-semibold">
                  <Check
                    size={16}
                    aria-hidden="true"
                    className="text-success"
                  />
                  Bought by {buyerLabel(p, user.id, currentMembers)} ·{" "}
                  {formatDate(p.purchased_at)}
                </p>
              ),
            };
          }}
          itemActions={(item) => {
            const p = purchases.get(item.id);
            if (!p) {
              return (
                <BoughtButton
                  mode="buy"
                  circleId={circleId}
                  itemId={item.id}
                  itemTitle={item.title}
                />
              );
            }
            return canUndo(p, user.id) ? (
              <BoughtButton
                mode="undo"
                circleId={circleId}
                itemId={item.id}
                itemTitle={item.title}
              />
            ) : null;
          }}
        />
      )}
    </div>
  );
}
