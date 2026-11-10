"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fieldErrors } from "@/lib/auth/validation";
import type { FormState } from "@/lib/auth/state";
import { getOrigin } from "@/lib/origin";
import { createClient } from "@/lib/supabase/server";
import { generateInviteToken, hashInviteToken } from "./invite-token";
import {
  circleNameSchema,
  createCircleSchema,
  idSchema,
  inviteOptionsSchema,
} from "./validation";

function field(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v : "";
}

const GENERIC = "Something went wrong. Please try again.";

export async function createCircleAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { name: field(formData, "name") };
  const parsed = createCircleSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_circle", {
    p_name: parsed.data.name,
  });
  if (error || typeof data !== "string") {
    if (error?.message.includes("circle limit")) {
      return {
        error: "You already own 10 Circles, which is the limit.",
        values,
      };
    }
    return { error: GENERIC, values };
  }
  redirect(`/circles/${data}?welcome=1`);
}

export async function renameCircleAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { name: field(formData, "name") };
  const id = idSchema.safeParse(field(formData, "circleId"));
  const name = circleNameSchema.safeParse(values.name);
  if (!id.success) return { error: GENERIC, values };
  if (!name.success) {
    return { fieldErrors: { name: name.error.issues[0].message }, values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("circles")
    .update({ name: name.data })
    .eq("id", id.data)
    .select("id");
  if (error || !data?.length) return { error: GENERIC, values };

  revalidatePath(`/circles/${id.data}`, "layout");
  return { message: "Name saved.", values: { name: name.data } };
}

/** Creates a link and shows it once: only its hash is kept, so it can never be shown again. */
export async function createInviteAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = inviteOptionsSchema.safeParse({
    circleId: field(formData, "circleId"),
    days: field(formData, "days"),
    maxUses: field(formData, "maxUses"),
  });
  if (!parsed.success) return { error: GENERIC };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: GENERIC };

  const token = generateInviteToken();
  const expires = new Date(Date.now() + parsed.data.days * 86_400_000);
  const { error } = await supabase.from("circle_invites").insert({
    circle_id: parsed.data.circleId,
    token_hash: hashInviteToken(token),
    created_by: user.id,
    expires_at: expires.toISOString(),
    max_uses: parsed.data.maxUses,
  });
  if (error) return { error: GENERIC };

  revalidatePath(`/circles/${parsed.data.circleId}/settings`);
  return {
    message: "Your invite link is ready. Copy it now: it won't be shown again.",
    values: { link: `${await getOrigin()}/join/${token}` },
  };
}

export async function revokeInviteAction(formData: FormData) {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  const inviteId = idSchema.safeParse(field(formData, "inviteId"));
  if (!circleId.success || !inviteId.success) return;

  const supabase = await createClient();
  await supabase
    .from("circle_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId.data)
    .eq("circle_id", circleId.data);
  revalidatePath(`/circles/${circleId.data}/settings`);
}

export async function joinCircleAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = field(formData, "token");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_circle", {
    raw_token: token,
  });
  if (error || typeof data !== "string") {
    return {
      error: "This invite isn't valid. Ask the Circle owner for a new link.",
    };
  }
  redirect(`/circles/${data}`);
}

export async function removeMemberAction(formData: FormData) {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  const userId = idSchema.safeParse(field(formData, "userId"));
  if (!circleId.success || !userId.success) return;

  const supabase = await createClient();
  await supabase
    .from("circle_members")
    .delete()
    .eq("circle_id", circleId.data)
    .eq("user_id", userId.data);
  revalidatePath(`/circles/${circleId.data}`, "layout");
}

export async function leaveCircleAction(formData: FormData) {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  if (!circleId.success) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data } = await supabase
    .from("circle_members")
    .delete()
    .eq("circle_id", circleId.data)
    .eq("user_id", user.id)
    .select("user_id");
  // Owners are refused by the database; leave them where they are.
  if (data?.length) redirect("/circles");
}

export async function transferOwnershipAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  const newOwner = idSchema.safeParse(field(formData, "newOwner"));
  const password = field(formData, "password");
  if (!circleId.success) return { error: GENERIC };
  if (!newOwner.success) {
    return { fieldErrors: { newOwner: "Choose who should take over" } };
  }
  if (!password) return { fieldErrors: { password: "Enter your password" } };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { error: GENERIC };

  // Handing over a Circle is serious, so ask for the password again.
  const { error: authError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password,
  });
  if (authError) {
    return { fieldErrors: { password: "That password is not correct" } };
  }

  const { error } = await supabase.rpc("transfer_ownership", {
    p_circle: circleId.data,
    p_new_owner: newOwner.data,
  });
  if (error) return { error: GENERIC };

  redirect(`/circles/${circleId.data}`);
}

export async function deleteCircleAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  const typed = field(formData, "confirmName").trim();
  if (!circleId.success) return { error: GENERIC };

  const supabase = await createClient();
  const { data: circle } = await supabase
    .from("circles")
    .select("name")
    .eq("id", circleId.data)
    .maybeSingle();
  if (!circle) return { error: GENERIC };
  if (typed !== circle.name) {
    return {
      fieldErrors: { confirmName: "Type the Circle's name exactly to confirm" },
    };
  }

  const { data, error } = await supabase
    .from("circles")
    .delete()
    .eq("id", circleId.data)
    .select("id");
  if (error || !data?.length) return { error: GENERIC };
  redirect("/circles");
}
