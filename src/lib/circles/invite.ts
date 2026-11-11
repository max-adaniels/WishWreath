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

export const CODE_LENGTH = 8;

/** What someone typed (spaces, dashes, anything) down to just its digits, at most eight. */
export function digitsOf(input: string): string {
  return input.replace(/\D/g, "").slice(0, CODE_LENGTH);
}

/** "12345678" -> "1234 5678", also while it is still being typed ("123" -> "123"). */
export function formatCode(input: string): string {
  const d = digitsOf(input);
  return d.length > 4 ? `${d.slice(0, 4)} ${d.slice(4)}` : d;
}

/** The eight digits, or null if what was typed is not a complete code. */
export function parseCode(input: string): string | null {
  const d = input.replace(/\D/g, "");
  return d.length === CODE_LENGTH ? d : null;
}

export const EXPIRY_CHOICES = [
  { days: 1, label: "1 day" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
] as const;
export const MAX_USES_CHOICES = [1, 5, 20, 100] as const;
