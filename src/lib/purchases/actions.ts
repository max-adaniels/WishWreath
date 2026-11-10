"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { ActionResult } from "@/lib/circles/actions";
import { idSchema } from "@/lib/circles/validation";
import { processOutbox } from "@/lib/notifications/process";
import { getOrigin } from "@/lib/origin";
import { createClient } from "@/lib/supabase/server";

const GENERIC = "Something went wrong. Please try again.";

function field(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v : "";
}

function refresh(circleId: string) {
  // Every page of this Circle shows bought status or the feed, so refresh them all.
  revalidatePath(`/circles/${circleId}`, "layout");
}

/** "I bought this". The database refuses your own items and a second buyer. */
export async function markBoughtAction(
  formData: FormData,
): Promise<ActionResult> {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  const itemId = idSchema.safeParse(field(formData, "itemId"));
  if (!circleId.success || !itemId.success) return { error: GENERIC };

  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_bought", { p_item: itemId.data });
  if (error) {
    refresh(circleId.data);
    if (error.message.includes("duplicate key")) {
      return { error: "Someone else just marked that as bought." };
    }
    return { error: "You can't mark that as bought." };
  }

  refresh(circleId.data);

  // Send "instant" emails after the response, so the buyer isn't kept waiting. If it fails,
  // the rows stay queued and the daily run sends them.
  const baseUrl = await getOrigin();
  after(async () => {
    try {
      await processOutbox("instant", baseUrl);
    } catch {
      // Deliberately quiet: nothing for the buyer to act on.
    }
  });

  return { message: "Marked as bought" };
}

/** Undo: only the person who marked it can do this. */
export async function unmarkBoughtAction(
  formData: FormData,
): Promise<ActionResult> {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  const itemId = idSchema.safeParse(field(formData, "itemId"));
  if (!circleId.success || !itemId.success) return { error: GENERIC };

  const supabase = await createClient();
  const { error } = await supabase.rpc("unmark_bought", {
    p_item: itemId.data,
  });
  if (error) return { error: GENERIC };

  refresh(circleId.data);
  return { message: "Undone" };
}
