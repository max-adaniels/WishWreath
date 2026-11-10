import type { SupabaseClient } from "@supabase/supabase-js";
import { CATEGORIES, type CategoryKey } from "./categories";

export type WishLink = {
  id: string;
  url: string;
  label: string | null;
  position: number;
};

export type WishItem = {
  id: string;
  category: CategoryKey;
  title: string;
  note: string | null;
  price_cents: number | null;
  created_at: string;
  item_links: WishLink[];
};

/**
 * One person's items in one Circle, newest first, links in the order they were entered.
 * Deliberately never touches purchases: this is also what the owner sees of their own list.
 */
export async function fetchWishes(
  supabase: SupabaseClient,
  circleId: string,
  ownerId: string,
): Promise<WishItem[]> {
  const { data, error } = await supabase
    .from("items")
    .select(
      "id, category, title, note, price_cents, created_at, item_links(id, url, label, position)",
    )
    .eq("circle_id", circleId)
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Couldn't load the list");

  return ((data ?? []) as unknown as WishItem[]).map((item) => ({
    ...item,
    item_links: [...(item.item_links ?? [])].sort(
      (a, b) => a.position - b.position,
    ),
  }));
}

/** Groups items under the four categories, always in Want, Need, Wear, Read order. */
export function groupByCategory(items: WishItem[]) {
  return CATEGORIES.map((category) => ({
    category,
    items: items.filter((i) => i.category === category.key),
  }));
}
