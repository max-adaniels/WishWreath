import { BackLink } from "@/components/ui/back-link";
import { notFound, redirect } from "next/navigation";
import {
  DeleteCircleForm,
  RenameForm,
  TransferForm,
} from "@/components/circles/circle-forms";
import { ConfirmForm } from "@/components/circles/confirm-form";
import { CopyCode } from "@/components/circles/copy-code";
import { NewInviteForm } from "@/components/circles/new-invite-form";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { removeMemberAction, revokeInviteAction } from "@/lib/circles/actions";
import { inviteStatus, type InviteRow } from "@/lib/circles/invite";
import { SESSION_ENDED } from "@/lib/auth/session";
import { idSchema } from "@/lib/circles/validation";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Circle settings · Wishwreath" };

type InviteRecord = InviteRow & {
  id: string;
  created_at: string;
  /** Older invites made before codes existed have none. */
  code: string | null;
};
type MemberRow = {
  user_id: string;
  role: "owner" | "member";
  profiles: { display_name: string } | null;
};

const STATUS_LABEL = {
  active: "Active",
  expired: "Expired",
  revoked: "Revoked",
  full: "Used up",
} as const;

export default async function SettingsPage({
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
    .select("id, name, owner_id")
    .eq("id", circleId)
    .maybeSingle();
  if (!user) redirect(SESSION_ENDED);
  if (!circle) notFound();
  if (circle.owner_id !== user.id) redirect(`/circles/${circleId}`);

  const [{ data: inviteData }, { data: memberData }] = await Promise.all([
    supabase
      .from("circle_invites")
      .select(
        "id, created_at, expires_at, use_count, max_uses, revoked_at, code",
      )
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("circle_members")
      .select("user_id, role, profiles(display_name)")
      .eq("circle_id", circleId)
      .order("joined_at"),
  ]);
  const invites = (inviteData ?? []) as InviteRecord[];
  const members = (memberData ?? []) as unknown as MemberRow[];
  const others = members
    .filter((m) => m.user_id !== user.id)
    .map((m) => ({
      id: m.user_id,
      name: m.profiles?.display_name ?? "Member",
    }));
  const now = new Date();

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6">
      <div>
        <BackLink href={`/circles/${circleId}`}>{circle.name}</BackLink>
        <h1 className="mt-2 text-[32px] font-bold leading-[38px] text-pine">
          Circle settings
        </h1>
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="text-[22px] font-semibold leading-7">Name</h2>
        <RenameForm circleId={circleId} name={circle.name} />
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-[22px] font-semibold leading-7">Invites</h2>
        <p className="text-ink-muted">
          Each invite has an 8-digit code and a link. Anyone with either can
          join after signing in. They stop working when they expire, run out, or
          you revoke them.
        </p>
        <NewInviteForm circleId={circleId} circleName={circle.name} />

        {invites.length === 0 ? (
          <p className="text-ink-muted">No invite links yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {invites.map((inv) => {
              const status = inviteStatus(inv, now);
              return (
                <li
                  key={inv.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-surface-alt p-3"
                >
                  <div className="text-sm">
                    <p className="font-semibold">
                      {STATUS_LABEL[status]}
                      <span className="ml-2 font-normal text-ink-muted">
                        {inv.use_count} of {inv.max_uses} used
                      </span>
                    </p>
                    <p className="text-ink-muted">
                      Made {formatDate(inv.created_at, now)} · expires{" "}
                      {formatDate(inv.expires_at, now)}
                    </p>
                    {status === "active" && inv.code && (
                      <div className="mt-2">
                        <CopyCode code={inv.code} />
                      </div>
                    )}
                  </div>
                  {status === "active" && (
                    <ConfirmForm
                      compact
                      triggerLabel="Revoke"
                      title="Revoke this link?"
                      description="People who haven't used it yet won't be able to join with it. Anyone already in stays in."
                      confirmLabel="Revoke link"
                      action={revokeInviteAction}
                      fields={{ circleId, inviteId: inv.id }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-[22px] font-semibold leading-7">Members</h2>
        <ul className="flex flex-col gap-2">
          {members.map((m) => (
            <li
              key={m.user_id}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface-alt p-3"
            >
              <span className="font-semibold">
                {m.profiles?.display_name ?? "Member"}
                {m.user_id === user.id && (
                  <span className="ml-2 text-sm font-normal text-ink-muted">
                    (you)
                  </span>
                )}
              </span>
              {m.role === "owner" ? (
                <span className="rounded-full bg-surface px-3 py-1 text-sm font-semibold text-pine">
                  Owner
                </span>
              ) : (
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
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-[22px] font-semibold leading-7">Backup</h2>
        <p className="text-ink-muted">
          Download a copy of this Circle as a file: members, everyone&apos;s
          wishes and links, and the gifts marked as bought (never the ones for
          you). Keep it private. Only you, the owner, can download it.
        </p>
        <a
          href={`/circles/${circleId}/export`}
          download
          className={buttonClasses("secondary", true)}
        >
          Download a backup
        </a>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-[22px] font-semibold leading-7">
          Hand over this Circle
        </h2>
        <TransferForm circleId={circleId} members={others} />
      </Card>

      <Card className="flex flex-col gap-4 border border-error">
        <h2 className="text-[22px] font-semibold leading-7 text-error">
          Danger zone
        </h2>
        <p className="text-ink-muted">
          Deleting the Circle removes every member&apos;s wishes and the
          activity history. This can&apos;t be undone.
        </p>
        <DeleteCircleForm circleId={circleId} circleName={circle.name} />
      </Card>
    </div>
  );
}
