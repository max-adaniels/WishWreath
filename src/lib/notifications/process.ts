import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { composeMessage } from "./compose";
import { mailConfig, sendMail } from "./mailer";
import { planBatches, type EmailPref, type OutboxRow } from "./plan";
import { signUnsubscribe } from "./unsubscribe-token";

export type ProcessResult = {
  status: "not_configured" | "ok";
  sent: number;
  skipped: number;
  failed: number;
};

const NOT_CONFIGURED: ProcessResult = {
  status: "not_configured",
  sent: 0,
  skipped: 0,
  failed: 0,
};

/**
 * Sends the emails queued by mark_bought().
 *   "instant": people who chose instant emails, right after a purchase.
 *   "digest":  everyone else (daily setting), once a day, plus any instant send that failed.
 *
 * Rows are claimed (marked sent) before sending so two runs cannot email the same thing twice,
 * and released again if sending fails so a later run retries.
 */
export async function processOutbox(
  mode: "instant" | "digest",
  baseUrl: string,
): Promise<ProcessResult> {
  const admin = createAdminClient();
  const mail = mailConfig();
  const secret = process.env.EMAIL_LINK_SECRET;
  if (!admin || !mail || !secret) return NOT_CONFIGURED;

  const { data, error } = await admin
    .from("notification_outbox")
    .select(
      "id, user_id, created_at, activity:activity_id(id, type, item_id, item_title, circle_id, actor_id, subject_user_id)",
    )
    .is("sent_at", null)
    .order("id")
    .limit(500);
  if (error) throw new Error("Couldn't read the email queue");
  const rows = (data ?? []) as unknown as OutboxRow[];
  if (rows.length === 0)
    return { status: "ok", sent: 0, skipped: 0, failed: 0 };

  const itemIds = [
    ...new Set(rows.map((r) => r.activity?.item_id).filter(Boolean)),
  ] as string[];
  const circleIds = [
    ...new Set(rows.map((r) => r.activity?.circle_id).filter(Boolean)),
  ] as string[];
  const userIds = [
    ...new Set(
      rows
        .flatMap((r) => [
          r.user_id,
          r.activity?.actor_id,
          r.activity?.subject_user_id,
        ])
        .filter(Boolean),
    ),
  ] as string[];

  const [purchases, profiles, circles] = await Promise.all([
    itemIds.length
      ? admin.from("purchases").select("item_id").in("item_id", itemIds)
      : Promise.resolve({ data: [] as { item_id: string }[] }),
    admin
      .from("profiles")
      .select("id, display_name, email_pref")
      .in("id", userIds),
    circleIds.length
      ? admin.from("circles").select("id, name").in("id", circleIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);

  const names = new Map<string, string>();
  const prefs = new Map<string, EmailPref>();
  for (const p of profiles.data ?? []) {
    names.set(p.id, p.display_name);
    prefs.set(p.id, p.email_pref as EmailPref);
  }

  const plan = planBatches(rows, {
    mode,
    now: new Date(),
    stillBought: new Set((purchases.data ?? []).map((p) => p.item_id)),
    prefs,
    names,
    circleNames: new Map((circles.data ?? []).map((c) => [c.id, c.name])),
  });

  const result: ProcessResult = {
    status: "ok",
    sent: 0,
    skipped: plan.skip.length,
    failed: 0,
  };
  const nowIso = () => new Date().toISOString();

  if (plan.skip.length) {
    await admin
      .from("notification_outbox")
      .update({ sent_at: nowIso() })
      .in("id", plan.skip)
      .is("sent_at", null);
  }

  for (const batch of plan.send) {
    // Claim first; only rows we actually claimed are ours to send.
    const { data: claimed } = await admin
      .from("notification_outbox")
      .update({ sent_at: nowIso() })
      .in("id", batch.rowIds)
      .is("sent_at", null)
      .select("id");
    const mine = new Set((claimed ?? []).map((c: { id: number }) => c.id));
    if (mine.size === 0) continue;
    const entries = batch.entries.filter((_, i) => mine.has(batch.rowIds[i]));
    const claimedIds = [...mine];

    try {
      const { data: userData } = await admin.auth.admin.getUserById(
        batch.userId,
      );
      const to = userData.user?.email;
      if (!to) {
        result.skipped += claimedIds.length;
        continue;
      }
      const token = signUnsubscribe(batch.userId, secret);
      const message = composeMessage({
        recipientName: names.get(batch.userId) ?? "there",
        entries,
        baseUrl,
        unsubscribeUrl: `${baseUrl}/unsubscribe?token=${encodeURIComponent(token)}`,
      });
      await sendMail(mail, to, message);
      result.sent += 1;
    } catch {
      // Put the rows back so a later run tries again.
      await admin
        .from("notification_outbox")
        .update({ sent_at: null })
        .in("id", claimedIds);
      result.failed += 1;
    }
  }

  return result;
}
