"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fieldErrors } from "@/lib/auth/validation";
import type { FormState } from "@/lib/auth/state";
import { getOrigin } from "@/lib/origin";
import { createClient } from "@/lib/supabase/server";
import { parseCode } from "./invite";
import {
  generateInviteToken,
  generateJoinCode,
  hashInviteToken,
} from "./invite-token";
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

  // Codes must be unique across all Circles; on the rare clash, pick another.
  let code = "";
  let failed = true;
  for (let attempt = 0; attempt < 5 && failed; attempt++) {
    code = generateJoinCode();
    const { error } = await supabase.from("circle_invites").insert({
      circle_id: parsed.data.circleId,
      token_hash: hashInviteToken(token),
      created_by: user.id,
      expires_at: expires.toISOString(),
      max_uses: parsed.data.maxUses,
      code,
    });
    if (!error) failed = false;
    else if (error.code !== "23505") break; // not a clash: stop and report
  }
  if (failed) return { error: GENERIC };

  revalidatePath(`/circles/${parsed.data.circleId}/settings`);
  return {
    message: "Your invite is ready. Share the code or the link.",
    values: { link: `${await getOrigin()}/join/${token}`, code },
  };
}

/** What the confirm dialog needs back: an error to show, or a message for the toast. */
export type ActionResult = { error?: string; message?: string };

export async function revokeInviteAction(
  formData: FormData,
): Promise<ActionResult> {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  const inviteId = idSchema.safeParse(field(formData, "inviteId"));
  if (!circleId.success || !inviteId.success) return { error: GENERIC };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("circle_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId.data)
    .eq("circle_id", circleId.data)
    .select("id");
  if (error || !data?.length) {
    return { error: "Couldn't revoke that link. Please try again." };
  }
  revalidatePath(`/circles/${circleId.data}/settings`);
  return { message: "Link revoked" };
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

/** Join by typing the 8-digit code. Wrong, expired and used-up codes all get the same answer. */
export async function joinByCodeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const typed = field(formData, "code");
  const code = parseCode(typed);
  if (!code) {
    return {
      fieldErrors: { code: "Enter all 8 digits" },
      values: { code: typed },
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_circle_by_code", {
    p_code: code,
  });
  const result = (
    data as { out_status: string; out_circle: string | null }[] | null
  )?.[0];

  if (error || !result) return { error: GENERIC, values: { code: typed } };
  if (result.out_status === "too_many") {
    return {
      error:
        "Too many wrong tries. Please wait an hour, or ask the Circle owner to check the code.",
    };
  }
  if (result.out_status !== "ok" || !result.out_circle) {
    return {
      error:
        "That code isn't right, or it has expired. Check it and try again.",
      values: { code: typed },
    };
  }
  redirect(`/circles/${result.out_circle}`);
}

export async function removeMemberAction(
  formData: FormData,
): Promise<ActionResult> {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  const userId = idSchema.safeParse(field(formData, "userId"));
  if (!circleId.success || !userId.success) return { error: GENERIC };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("circle_members")
    .delete()
    .eq("circle_id", circleId.data)
    .eq("user_id", userId.data)
    .select("user_id");
  // The database only lets the owner remove ordinary members; zero rows means it refused.
  if (error || !data?.length) {
    return { error: "Couldn't remove that member. Please try again." };
  }
  revalidatePath(`/circles/${circleId.data}`, "layout");
  return { message: "Member removed" };
}

export async function leaveCircleAction(
  formData: FormData,
): Promise<ActionResult> {
  const circleId = idSchema.safeParse(field(formData, "circleId"));
  if (!circleId.success) return { error: GENERIC };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: GENERIC };

  const { data, error } = await supabase
    .from("circle_members")
    .delete()
    .eq("circle_id", circleId.data)
    .eq("user_id", user.id)
    .select("user_id");
  // Owners are refused by the database, so they must hand the Circle over first.
  if (error || !data?.length) {
    return {
      error:
        "You can't leave while you own this Circle. Hand it to someone else in Settings first.",
    };
  }
  redirect("/circles");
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
