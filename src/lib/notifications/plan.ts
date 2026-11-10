export type EmailPref = "instant" | "daily" | "off";

export type OutboxRow = {
  id: number;
  user_id: string;
  created_at: string;
  activity: {
    id: number;
    type: string;
    item_id: string | null;
    item_title: string | null;
    circle_id: string;
    actor_id: string | null;
    subject_user_id: string | null;
  } | null;
};

export type Entry = {
  buyer: string;
  forName: string;
  itemTitle: string;
  circleId: string;
  circleName: string;
};

export type Batch = { userId: string; rowIds: number[]; entries: Entry[] };

export type PlanContext = {
  mode: "instant" | "digest";
  now: Date;
  /** Items that are still marked as bought right now. */
  stillBought: ReadonlySet<string>;
  prefs: ReadonlyMap<string, EmailPref>;
  names: ReadonlyMap<string, string>;
  circleNames: ReadonlyMap<string, string>;
};

/** Anything queued for longer than this is dropped rather than sent late. */
export const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Decides who gets which email, and which queued rows to close without sending.
 *
 * The recipient of a gift, and the person who bought it, never appear in a batch even if the
 * queue somehow contains them: this is the last line of defence for the secrecy rule.
 */
export function planBatches(
  rows: readonly OutboxRow[],
  ctx: PlanContext,
): { send: Batch[]; skip: number[] } {
  const skip: number[] = [];
  const byUser = new Map<string, Batch>();

  for (const row of rows) {
    const a = row.activity;
    const age = ctx.now.getTime() - new Date(row.created_at).getTime();
    const pref = ctx.prefs.get(row.user_id) ?? "daily";

    const unusable =
      !a ||
      a.type !== "item_bought" ||
      !a.item_id ||
      age > MAX_AGE_MS ||
      row.user_id === a.subject_user_id ||
      row.user_id === a.actor_id ||
      !ctx.stillBought.has(a.item_id) ||
      pref === "off";
    if (unusable) {
      skip.push(row.id);
      continue;
    }

    // "Instant" runs only handle instant people; their failed rows are retried by the digest run.
    if (ctx.mode === "instant" && pref !== "instant") continue;

    const batch = byUser.get(row.user_id) ?? {
      userId: row.user_id,
      rowIds: [],
      entries: [],
    };
    batch.rowIds.push(row.id);
    batch.entries.push({
      buyer: (a.actor_id && ctx.names.get(a.actor_id)) || "Someone",
      forName:
        (a.subject_user_id && ctx.names.get(a.subject_user_id)) || "a member",
      itemTitle: a.item_title ?? "a gift",
      circleId: a.circle_id,
      circleName: ctx.circleNames.get(a.circle_id) ?? "your Circle",
    });
    byUser.set(row.user_id, batch);
  }

  return { send: [...byUser.values()], skip };
}
