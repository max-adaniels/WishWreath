export type FeedRow = {
  type: string;
  item_title: string | null;
  actor: { display_name: string } | null;
  subject: { display_name: string } | null;
};

const FORMER = "A former member";

/** One plain-language sentence per feed entry. */
export function describeActivity(row: FeedRow): string {
  const who = row.actor?.display_name ?? FORMER;
  const subject = row.subject?.display_name ?? FORMER;
  const item = row.item_title ? `“${row.item_title}”` : "a gift";
  switch (row.type) {
    case "member_joined":
      return `${who} joined the Circle`;
    case "member_left":
      return `${who} left the Circle`;
    case "item_added":
      return `${who} added ${item}`;
    case "item_bought":
      return `${who} bought ${item} for ${subject}`;
    case "item_unbought":
      return `${who} undid their purchase of ${item}`;
    case "ownership_transferred":
      return `${who} made ${subject} the Circle owner`;
    default:
      return `${who} did something in the Circle`;
  }
}
