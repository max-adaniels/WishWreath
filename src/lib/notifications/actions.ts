"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/auth/state";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { verifyUnsubscribe } from "./unsubscribe-token";

const PREFS = ["instant", "daily", "off"] as const;

/** Saves the signed-in person's "email me when a gift is bought" choice. */
export async function updateEmailPrefAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const pref = formData.get("pref");
  if (
    typeof pref !== "string" ||
    !(PREFS as readonly string[]).includes(pref)
  ) {
    return { error: "Choose one of the options." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };

  const { data, error } = await supabase
    .from("profiles")
    .update({ email_pref: pref })
    .eq("id", user.id)
    .select("id");
  if (error || !data?.length)
    return { error: "Couldn't save that. Please try again." };

  revalidatePath("/account");
  return { message: "Saved." };
}

/** The "stop these emails" link in every email. Works without signing in, using a signed token. */
export async function unsubscribeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = formData.get("token");
  const secret = process.env.EMAIL_LINK_SECRET;
  const userId =
    typeof token === "string" && secret
      ? verifyUnsubscribe(token, secret)
      : null;
  if (!userId) return { error: "This link isn't valid." };

  const admin = createAdminClient();
  if (!admin) return { error: "Something went wrong. Please try again later." };

  const { error } = await admin
    .from("profiles")
    .update({ email_pref: "off" })
    .eq("id", userId);
  if (error) return { error: "Something went wrong. Please try again later." };
  return {
    message:
      "Done. You won't get any more “bought” emails. You can turn them back on in your account.",
  };
}
