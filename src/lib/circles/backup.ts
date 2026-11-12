export type BackupInput = {
  circleName: string;
  /** The Circle owner downloading this. Marks on their own wishes are never included. */
  ownerId: string;
  members: {
    user_id: string;
    role: string;
    joined_at: string;
    profiles: { display_name: string } | null;
  }[];
  items: {
    id: string;
    owner_id: string;
    category: string;
    title: string;
    note: string | null;
    price_cents: number | null;
    created_at: string;
    item_links: { url: string; label: string | null; position: number }[];
  }[];
  purchases: {
    item_id: string;
    buyer_name: string | null;
    purchased_at: string;
  }[];
};

/**
 * A readable copy of one Circle for the owner: who is in it, everyone's wishes and links, and
 * which gifts are marked as bought. Left out on purpose: invite links and codes, email
 * addresses, and any bought mark on the owner's own wishes (they must never learn those).
 */
export function buildCircleBackup(input: BackupInput, now = new Date()) {
  const own = new Set(
    input.items.filter((i) => i.owner_id === input.ownerId).map((i) => i.id),
  );
  const marks = new Map(
    input.purchases
      .filter((p) => !own.has(p.item_id))
      .map((p) => [p.item_id, p]),
  );
  const nameOf = new Map(
    input.members.map((m) => [m.user_id, m.profiles?.display_name ?? null]),
  );

  return {
    exportedAt: now.toISOString(),
    about: `A copy of the Circle "${input.circleName}" from Wishwreath: its members, their wishes and links, and the gifts marked as bought. Keep it private: it shows who bought what.`,
    circle: { name: input.circleName },
    members: input.members.map((m) => ({
      name: m.profiles?.display_name ?? null,
      role: m.role,
      joinedAt: m.joined_at,
    })),
    lists: input.members.map((m) => ({
      member: nameOf.get(m.user_id) ?? null,
      wishes: input.items
        .filter((i) => i.owner_id === m.user_id)
        .map((i) => {
          const mark = marks.get(i.id);
          return {
            category: i.category,
            title: i.title,
            note: i.note,
            priceCents: i.price_cents,
            priceRand: i.price_cents === null ? null : i.price_cents / 100,
            addedAt: i.created_at,
            links: [...i.item_links]
              .sort((a, b) => a.position - b.position)
              .map((l) => ({ url: l.url, label: l.label })),
            ...(mark
              ? {
                  boughtBy: mark.buyer_name ?? "a former member",
                  boughtAt: mark.purchased_at,
                }
              : {}),
          };
        }),
    })),
  };
}

/** A safe file name such as "wishwreath-christmas-2026-2026-12-01.json". */
export function backupFileName(circleName: string, now = new Date()) {
  const slug =
    circleName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "circle";
  return `wishwreath-${slug}-${now.toISOString().slice(0, 10)}.json`;
}
