"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isPasswordPwned } from "@/lib/auth/pwned";
import type { FormState } from "@/lib/auth/state";
import { verifyPassword } from "@/lib/auth/verify-password";
import { fieldErrors } from "@/lib/auth/validation";
import { getOrigin } from "@/lib/origin";
import { secondStepDone } from "@/lib/mfa/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  updateNameSchema,
} from "./validation";

const GENERIC = "Something went wrong. Please try again.";
const WRONG_PASSWORD = "That password is not correct";
const BREACHED =
  "That password has appeared in a known data breach. Choose a different one.";

function field(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v : "";
}

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // A two-factor user who has not yet entered their code gets no access to account changes.
  if (user && !(await secondStepDone(supabase, user))) {
    return { supabase, user: null };
  }
  return { supabase, user };
}

export async function updateNameAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { name: field(formData, "name") };
  const parsed = updateNameSchema.safeParse(values);
  if (!parsed.success)
    return { fieldErrors: fieldErrors(parsed.error), values };

  const { supabase, user } = await currentUser();
  if (!user) return { error: "Please sign in again.", values };

  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.name })
    .eq("id", user.id)
    .select("id");
  if (error || !data?.length) return { error: GENERIC, values };

  revalidatePath("/", "layout");
  return { message: "Name saved.", values: { name: parsed.data.name } };
}

export async function changeEmailAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { email: field(formData, "email") };
  const parsed = changeEmailSchema.safeParse({
    ...values,
    password: field(formData, "password"),
  });
  if (!parsed.success)
    return { fieldErrors: fieldErrors(parsed.error), values };

  const { supabase, user } = await currentUser();
  if (!user?.email) return { error: "Please sign in again.", values };
  if (parsed.data.email === user.email.toLowerCase()) {
    return {
      fieldErrors: { email: "That is already your email address" },
      values,
    };
  }
  if (!(await verifyPassword(user.email, parsed.data.password))) {
    return { fieldErrors: { password: WRONG_PASSWORD }, values };
  }

  const { error } = await supabase.auth.updateUser(
    { email: parsed.data.email },
    {
      emailRedirectTo: `${await getOrigin()}/auth/confirm?next=${encodeURIComponent("/account")}`,
    },
  );
  if (error) {
    if (error.status === 429) {
      return {
        error: "Too many attempts. Please wait a while and try again.",
        values,
      };
    }
    return { error: GENERIC, values };
  }
  return {
    message:
      "We've sent a confirmation link to the new address. Your email changes once you open it.",
    values: { email: "" },
  };
}

export async function changePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = changePasswordSchema.safeParse({
    current: field(formData, "current"),
    password: field(formData, "password"),
    confirm: field(formData, "confirm"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const { supabase, user } = await currentUser();
  if (!user?.email) return { error: "Please sign in again." };
  if (!(await verifyPassword(user.email, parsed.data.current))) {
    return { fieldErrors: { current: WRONG_PASSWORD } };
  }
  if (await isPasswordPwned(parsed.data.password)) {
    return { fieldErrors: { password: BREACHED } };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    if (error.code === "weak_password") {
      return { fieldErrors: { password: "Choose a stronger password." } };
    }
    return { error: GENERIC };
  }

  // A changed password should end every other sign-in, in case someone else had access.
  await supabase.auth.signOut({ scope: "others" });
  return {
    message: "Password changed. Any other devices have been signed out.",
  };
}

/** Permanently deletes the account and everything it owns. Needs the password again. */
export async function deleteAccountAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = deleteAccountSchema.safeParse({
    password: field(formData, "password"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const { supabase, user } = await currentUser();
  if (!user?.email) return { error: "Please sign in again." };
  if (!(await verifyPassword(user.email, parsed.data.password))) {
    return { fieldErrors: { password: WRONG_PASSWORD } };
  }

  // The database would refuse anyway, but this says why and what to do.
  const { data: owned } = await supabase
    .from("circles")
    .select("name")
    .eq("owner_id", user.id);
  if (owned && owned.length > 0) {
    const names = owned.map((c: { name: string }) => `“${c.name}”`).join(", ");
    return {
      error: `You still own ${names}. Hand the Circle to someone else, or delete it, in its Settings first.`,
    };
  }

  const admin = createAdminClient();
  if (!admin)
    return {
      error:
        "Deleting accounts isn't available right now. Please try again later.",
    };

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: GENERIC };

  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // The account is already gone; the cookies are cleared on the next request anyway.
  }
  redirect("/?deleted=1");
}
