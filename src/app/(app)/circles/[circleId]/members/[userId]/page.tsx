import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { WishSections } from "@/components/wishes/wish-sections";
import { idSchema } from "@/lib/circles/validation";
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
  if (!user) notFound();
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

  return (
    <div className="mx-auto max-w-[640px]">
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
        <WishSections items={items} emptyText={() => "Nothing here yet."} />
      )}
    </div>
  );
}
