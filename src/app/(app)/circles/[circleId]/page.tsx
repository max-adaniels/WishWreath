import { Bell, ChevronRight, Gift, Settings } from "lucide-react";
import { BackLink } from "@/components/ui/back-link";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ConfirmForm } from "@/components/circles/confirm-form";
import { RememberCircle } from "@/components/circles/remember-circle";
import { LiveRefresh } from "@/components/live/live-refresh";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  avatarClass,
  initialsOf,
  MemberWishlist,
} from "@/components/wishes/member-wishlist";
import { leaveCircleAction, removeMemberAction } from "@/lib/circles/actions";
import { SESSION_ENDED } from "@/lib/auth/session";
import { idSchema } from "@/lib/circles/validation";
import type { Purchase } from "@/lib/purchases/status";
import { createClient } from "@/lib/supabase/server";
import { fetchCircleWishes } from "@/lib/wishes/queries";

type MemberRow = {
  user_id: string;
  role: "owner" | "member";
  profiles: { display_name: string } | null;
};

export default async function CirclePage({
  params,
  searchParams,
}: {
  params: Promise<{ circleId: string }>;
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { circleId } = await params;
  const { welcome } = await searchParams;
  if (!idSchema.safeParse(circleId).success) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Row-level security means a non-member simply gets nothing back here.
  const { data: circle } = await supabase
    .from("circles")
    .select("id, name, owner_id")
    .eq("id", circleId)
    .maybeSingle();
  if (!user) redirect(SESSION_ENDED);
  if (!circle) notFound();

  const [{ data: memberData }, wishesByOwner, { data: purchaseData }] =
    await Promise.all([
      supabase
        .from("circle_members")
        .select("user_id, role, profiles(display_name)")
        .eq("circle_id", circleId)
        .order("joined_at"),
      fetchCircleWishes(supabase, circleId),
      // The database hides marks on your own items from you, and your own list is not shown here.
      supabase
        .from("purchases")
        .select("item_id, buyer_id, buyer_name, purchased_at")
        .eq("circle_id", circleId),
    ]);
  const members = (memberData ?? []) as unknown as MemberRow[];
  const isOwner = circle.owner_id === user.id;
  const others = members.filter((m) => m.user_id !== user.id);
  const currentMembers = new Set(members.map((m) => m.user_id));
  const bought = new Map(
    ((purchaseData ?? []) as Purchase[]).map((p) => [p.item_id, p]),
  );
  const nameOf = (m: MemberRow) => m.profiles?.display_name ?? "Member";

  return (
    <>
      <LiveRefresh circleId={circleId} />
      <RememberCircle circleId={circleId} />
      <BackLink href="/circles">My Circles</BackLink>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-[34px] font-bold leading-[40px] text-pine">
            {circle.name}
          </h1>
          <p className="text-sm text-ink-muted">
            {members.length === 1 ? "1 member" : `${members.length} members`}
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink
            href={`/circles/${circleId}/activity`}
            variant="secondary"
          >
            <Bell size={18} aria-hidden="true" />
            Activity
          </ButtonLink>
          {isOwner && (
            <ButtonLink
              href={`/circles/${circleId}/settings`}
              variant="secondary"
            >
              <Settings size={18} aria-hidden="true" />
              Settings
            </ButtonLink>
          )}
        </div>
      </div>

      {isOwner && (welcome || members.length === 1) && (
        <Card className="mt-6 bg-sage dark:bg-sage">
          <p className="font-semibold">Invite your family</p>
          <p className="mt-1 text-ink-muted">
            Make an invite link in Settings and send it to the people who should
            join.
          </p>
          <div className="mt-3">
            <ButtonLink href={`/circles/${circleId}/settings`}>
              Make an invite link
            </ButtonLink>
          </div>
        </Card>
      )}

      {others.length > 0 && (
        <nav
          aria-label="Jump to someone's list"
          className="sticky top-0 z-10 -mx-4 mt-4 overflow-x-auto bg-bg px-4 py-2 sm:-mx-6 sm:px-6"
        >
          <ul className="flex gap-2">
            {others.map((m) => (
              <li key={m.user_id} className="shrink-0">
                <a
                  href={`#member-${m.user_id}`}
                  className="flex min-h-11 items-center gap-2 rounded-full bg-surface py-1 pl-1 pr-4 text-sm font-semibold border border-border"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${avatarClass(m.user_id)}`}
                  >
                    {initialsOf(nameOf(m))}
                  </span>
                  {nameOf(m)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mt-4 grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <Link
            href={`/circles/${circleId}/my-list`}
            className="tag lift flex min-h-16 items-center gap-3 bg-surface p-4 pr-9"
            style={{ "--tag": "var(--cranberry)" } as React.CSSProperties}
          >
            <Gift size={24} aria-hidden="true" className="text-cranberry" />
            <span className="flex-1">
              <span className="block font-semibold">My list</span>
              <span className="block text-sm text-ink-muted">
                Add what you&apos;d like, with links to where to find it.
              </span>
            </span>
            <ChevronRight
              size={20}
              aria-hidden="true"
              className="text-ink-muted"
            />
          </Link>

          {others.length === 0 ? (
            <Card>
              <p className="font-semibold">No one else is here yet.</p>
              <p className="mt-1 text-ink-muted">
                When family join, their wish lists appear right here.
              </p>
            </Card>
          ) : (
            others.map((m) => (
              <MemberWishlist
                key={m.user_id}
                circleId={circleId}
                viewerId={user.id}
                member={{ id: m.user_id, name: nameOf(m) }}
                items={wishesByOwner.get(m.user_id) ?? []}
                bought={bought}
                currentMembers={currentMembers}
              />
            ))
          )}
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-4">
          <section aria-labelledby="members-heading">
            <h2
              id="members-heading"
              className="text-[22px] font-semibold leading-7"
            >
              Members
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {members.map((m) => (
                <li
                  key={m.user_id}
                  className="flex items-center gap-3 rounded-card bg-surface p-3 border border-border"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarClass(m.user_id)}`}
                  >
                    {initialsOf(nameOf(m))}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {nameOf(m)}
                    {m.user_id === user.id && (
                      <span className="ml-2 text-sm font-normal text-ink-muted">
                        (you)
                      </span>
                    )}
                  </span>
                  {m.role === "owner" && (
                    <span className="rounded-full bg-surface-alt px-3 py-1 text-sm font-semibold text-pine">
                      Owner
                    </span>
                  )}
                  {isOwner && m.role === "member" && (
                    <ConfirmForm
                      compact
                      triggerLabel="Remove"
                      title={`Remove ${m.profiles?.display_name ?? "this member"}?`}
                      description="They lose access to this Circle straight away and their wishes here are deleted. They can rejoin with a new invite link."
                      confirmLabel="Remove member"
                      action={removeMemberAction}
                      fields={{ circleId, userId: m.user_id }}
                    />
                  )}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {!isOwner && (
        <div className="mt-10">
          <ConfirmForm
            triggerLabel="Leave this Circle"
            title={`Leave ${circle.name}?`}
            description="Your wishes in this Circle will be deleted. You can rejoin later with a new invite link."
            confirmLabel="Leave Circle"
            action={leaveCircleAction}
            fields={{ circleId }}
          />
        </div>
      )}
    </>
  );
}
