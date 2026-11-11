export type Purchase = {
  item_id: string;
  buyer_id: string | null;
  buyer_name: string | null;
  purchased_at: string;
};

/** Who to say bought it: "you", their name while they are in the Circle, else "a former member". */
export function buyerLabel(
  purchase: Purchase,
  viewerId: string,
  currentMemberIds: ReadonlySet<string>,
): string {
  if (purchase.buyer_id === viewerId) return "you";
  if (
    purchase.buyer_id &&
    purchase.buyer_name &&
    currentMemberIds.has(purchase.buyer_id)
  ) {
    return purchase.buyer_name;
  }
  return "a former member";
}

/** Only the person who bought it can undo it. */
export function canUndo(purchase: Purchase, viewerId: string): boolean {
  return purchase.buyer_id === viewerId;
}
