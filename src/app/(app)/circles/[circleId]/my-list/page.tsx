import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ConfirmForm } from "@/components/circles/confirm-form";
import { ItemDialog } from "@/components/wishes/item-dialog";
import { WishSections } from "@/components/wishes/wish-sections";
import { SESSION_ENDED } from "@/lib/auth/session";
import { idSchema } from "@/lib/circles/validation";
import { createClient } from "@/lib/supabase/server";
import { deleteWishAction } from "@/lib/wishes/actions";
import { fetchWishes } from "@/lib/wishes/queries";

export const metadata = { title: "My list · Wishwreath" };

export default async function MyListPage({
  params,
}: {
  params: Promise<{ circleId: string }>;
}) {
  const { circleId } = await params;
  if (!idSchema.safeParse(circleId).success) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: circle } = await supabase
    .from("circles")
    .select("id, name")
    .eq("id", circleId)
    .maybeSingle();
  if (!user) redirect(SESSION_ENDED);
  if (!circle) notFound();

  // Your own list: items and links only. Whether anything has been bought is never fetched here.
  const items = await fetchWishes(supabase, circleId, user.id);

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
      <h1 className="mt-2 text-[32px] font-bold leading-[38px] text-pine">
        My list
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        Everyone in {circle.name} can see this list.
      </p>

      <WishSections
        items={items}
        emptyText={(c) => c.prompt}
        sectionAction={(c) => (
          <ItemDialog
            circleId={circleId}
            defaultCategory={c.key}
            label={`Add to ${c.label}`}
            compact
          />
        )}
        itemActions={(item) => (
          <>
            <ItemDialog
              circleId={circleId}
              defaultCategory={item.category}
              item={item}
              label={`Edit ${item.title}`}
              compact
            />
            <ConfirmForm
              compact
              triggerLabel="Delete"
              title={`Delete “${item.title}”?`}
              description="It's removed from your list for everyone in the Circle."
              confirmLabel="Delete item"
              action={deleteWishAction}
              fields={{ circleId, itemId: item.id }}
            />
          </>
        )}
      />
    </div>
  );
}
