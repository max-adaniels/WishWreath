// Pure helpers, safe to import from client components (token code lives in invite-token.ts).

export type InviteRow = {
  expires_at: string;
  use_count: number;
  max_uses: number;
  revoked_at: string | null;
};

export type InviteStatus = "active" | "expired" | "revoked" | "full";

export function inviteStatus(
  invite: InviteRow,
  now = new Date(),
): InviteStatus {
  if (invite.revoked_at) return "revoked";
  if (new Date(invite.expires_at) <= now) return "expired";
  if (invite.use_count >= invite.max_uses) return "full";
  return "active";
}

export const EXPIRY_CHOICES = [
  { days: 1, label: "1 day" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
] as const;
export const MAX_USES_CHOICES = [1, 5, 20, 100] as const;
