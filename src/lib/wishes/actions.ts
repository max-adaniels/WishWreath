"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/auth/state";
import type { ActionResult } from "@/lib/circles/actions";
import { idSchema } from "@/lib/circles/validation";
import { createClient } from "@/lib/supabase/server";
import { parseWishForm } from "./validation";

const GENERIC = "Something went wrong. Please try again.";

function field(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v : "";
}

/** Adds a new item, or edits one when itemId is present. Item and links are saved together. */
export async function saveWishAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  if (!circleId.success) return { error: GENERIC };

  const rawItemId = field(formData, "itemId");
  const itemId = rawItemId ? idSchema.safeParse(rawItemId) : null;
  if (itemId && !itemId.success) return { error: GENERIC };

  const parsed = parseWishForm(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors };
  const wish = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_wish", {
    p_circle: circleId.data,
    p_item: itemId?.success ? itemId.data : null,
    p_category: wish.category,
    p_title: wish.title,
    p_note: wish.note,
    p_price_cents: wish.priceCents,
    p_links: wish.links,
  });
  if (error) {
    if (error.message.includes("at most 5 links")) {
      return { fieldErrors: { links: "You can add up to 5 links" } };
    }
    return { error: GENERIC };
  }

  revalidatePath(`/circles/${circleId.data}/my-list`);
  revalidatePath(`/circles/${circleId.data}`);
  return { message: itemId ? "Changes saved" : "Added to your list" };
}

export async function deleteWishAction(
  formData: FormData,
): Promise<ActionResult> {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  const itemId = idSchema.safeParse(field(formData, "itemId"));
  if (!circleId.success || !itemId.success) return { error: GENERIC };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .delete()
    .eq("id", itemId.data)
    .eq("circle_id", circleId.data)
    .select("id");
  // The database only lets people delete their own items; zero rows means it refused.
  if (error || !data?.length) {
    return { error: "Couldn't delete that item. Please try again." };
  }

  revalidatePath(`/circles/${circleId.data}/my-list`);
  revalidatePath(`/circles/${circleId.data}`);
  return { message: "Item deleted" };
}
