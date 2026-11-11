export type ExportInput = {
  email: string | null;
  profile: {
    display_name: string;
    email_pref: string;
    created_at: string;
  } | null;
  memberships: {
    role: string;
    joined_at: string;
    circles: { name: string } | null;
  }[];
  items: {
    category: string;
    title: string;
    note: string | null;
    price_cents: number | null;
    created_at: string;
    circle: { name: string } | null;
    item_links: { url: string; label: string | null; position: number }[];
  }[];
  purchases: {
    purchased_at: string;
    item: { title: string } | null;
  }[];
};

/**
 * What the person can download: their own account, wishes and purchases. It deliberately holds
 * no other member's name, list or wishes. Prices stay in cents with a rand amount beside them.
 */
export function buildExport(input: ExportInput, now = new Date()) {
  return {
    exportedAt: now.toISOString(),
    about:
      "Your data from Wishwreath: your account, the Circles you belong to, the wishes you added, and the gifts you marked as bought.",
    account: {
      email: input.email,
      displayName: input.profile?.display_name ?? null,
      emailNotifications: input.profile?.email_pref ?? null,
      createdAt: input.profile?.created_at ?? null,
    },
    circles: input.memberships.map((m) => ({
      name: m.circles?.name ?? null,
      role: m.role,
      joinedAt: m.joined_at,
    })),
    wishes: input.items.map((i) => ({
      circle: i.circle?.name ?? null,
      category: i.category,
      title: i.title,
      note: i.note,
      priceCents: i.price_cents,
      priceRand: i.price_cents === null ? null : i.price_cents / 100,
      addedAt: i.created_at,
      links: [...i.item_links]
        .sort((a, b) => a.position - b.position)
        .map((l) => ({ url: l.url, label: l.label })),
    })),
    giftsIMarkedAsBought: input.purchases.map((p) => ({
      item: p.item?.title ?? null,
      markedAt: p.purchased_at,
    })),
  };
}
