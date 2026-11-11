import { notFound, redirect } from "next/navigation";
import { LiveRefresh } from "@/components/live/live-refresh";
import { BackLink } from "@/components/ui/back-link";
import { SESSION_ENDED } from "@/lib/auth/session";
import { describeActivity, type FeedRow } from "@/lib/circles/feed";
import { idSchema } from "@/lib/circles/validation";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Activity · Wishwreath" };

type ActivityRow = FeedRow & { id: number; created_at: string };

export default async function ActivityPage({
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
  // Row-level security means a non-member simply gets nothing back here.
  const { data: circle } = await supabase
    .from("circles")
    .select("id, name")
    .eq("id", circleId)
    .maybeSingle();
  if (!user) redirect(SESSION_ENDED);
  if (!circle) notFound();

  const { data } = await supabase
    .from("activity")
    .select(
      "id, type, created_at, item_title, actor:profiles!actor_id(display_name), subject:profiles!subject_user_id(display_name)",
    )
    .eq("circle_id", circleId)
    .order("id", { ascending: false })
    .limit(50);
  const feed = (data ?? []) as unknown as ActivityRow[];

  return (
    <div className="mx-auto max-w-[640px]">
      <LiveRefresh circleId={circleId} />
      <BackLink href={`/circles/${circleId}`}>{circle.name}</BackLink>
      <h1 className="text-[32px] font-bold leading-[38px] text-pine">
        Activity
      </h1>
      <p className="mt-1 mb-6 text-ink-muted">
        What&apos;s been happening in {circle.name}.
      </p>

      {feed.length === 0 ? (
        <p className="text-ink-muted">
          Nothing yet. Add your wishes or invite family.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {feed.map((row) => (
            <li
              key={row.id}
              className="rounded-card border border-border bg-surface p-3"
            >
              <p>{describeActivity(row)}</p>
              <p className="text-sm text-ink-muted">
                {formatDateTime(row.created_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
