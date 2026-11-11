"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getOrigin as origin } from "@/lib/origin";
import { createClient } from "@/lib/supabase/server";
import { isPasswordPwned } from "./pwned";
import { safeNext } from "./redirect";
import type { FormState } from "./state";
import {
  fieldErrors,
  forgotSchema,
  resetSchema,
  signInSchema,
  signUpSchema,
} from "./validation";

const PENDING_EMAIL_COOKIE = "pending_email";
const PENDING_NEXT_COOKIE = "pending_next";
const BREACHED =
  "That password has appeared in a known data breach. Choose a different one.";
const TOO_MANY = "Too many attempts. Please wait a while and try again.";

function field(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v : "";
}

function isRateLimited(error: { status?: number; code?: string }): boolean {
  return (
    error.status === 429 ||
    error.code === "over_email_send_rate_limit" ||
    error.code === "over_request_rate_limit"
  );
}

/** Remembered for the "check your inbox" page so the address is never put in a URL. */
async function rememberPendingEmail(email: string, next = "/circles") {
  const store = await cookies();
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: 60 * 60,
    path: "/",
  };
  store.set(PENDING_EMAIL_COOKIE, email, options);
  // Remember where they were headed (for example an invite link) so "send again" keeps it.
  store.set(PENDING_NEXT_COOKIE, next, options);
}

export async function signUpAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = {
    name: field(formData, "name"),
    email: field(formData, "email"),
  };
  const parsed = signUpSchema.safeParse({
    ...values,
    password: field(formData, "password"),
    confirm: field(formData, "confirm"),
  });
  if (!parsed.success)
    return { fieldErrors: fieldErrors(parsed.error), values };

  const { name, email, password } = parsed.data;
  if (await isPasswordPwned(password)) {
    return { fieldErrors: { password: BREACHED }, values };
  }

  const next = safeNext(field(formData, "next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: name },
      emailRedirectTo: `${await origin()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  // An address that already has an account looks exactly like a new sign-up,
  // so nobody can use this form to find out who has an account.
  if (error && error.code !== "user_already_exists") {
    if (error.code === "weak_password") {
      return {
        fieldErrors: { password: "Choose a stronger password." },
        values,
      };
    }
    if (isRateLimited(error)) return { error: TOO_MANY, values };
    return {
      error: "We couldn't create your account. Please try again.",
      values,
    };
  }

  await rememberPendingEmail(email, next);
  redirect("/verify-email");
}

export async function signInAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { email: field(formData, "email") };
  const parsed = signInSchema.safeParse({
    ...values,
    password: field(formData, "password"),
  });
  if (!parsed.success)
    return { fieldErrors: fieldErrors(parsed.error), values };

  const { email, password } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      await rememberPendingEmail(email, safeNext(field(formData, "next")));
      redirect("/verify-email");
    }
    if (isRateLimited(error)) return { error: TOO_MANY, values };
    return { error: "Email or password is incorrect.", values };
  }

  const next = safeNext(field(formData, "next"));
  // Two-factor users still have to enter the code from their app.
  const { data: level } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (level?.nextLevel === "aal2" && level.currentLevel !== "aal2") {
    redirect(`/login/two-factor?next=${encodeURIComponent(next)}`);
  }
  redirect(next);
}

export async function forgotPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { email: field(formData, "email") };
  const parsed = forgotSchema.safeParse(values);
  if (!parsed.success)
    return { fieldErrors: fieldErrors(parsed.error), values };

  try {
    const supabase = await createClient();
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${await origin()}/auth/confirm?next=${encodeURIComponent("/reset-password")}`,
    });
  } catch {
    // Same answer whether or not the address has an account, or the request failed.
  }
  return { message: "If that email has an account, we've sent a reset link." };
}

export async function resendConfirmationAction(): Promise<FormState> {
  const store = await cookies();
  const email = store.get(PENDING_EMAIL_COOKIE)?.value;
  if (!email) return { error: "Please start again from the sign-up page." };
  const next = safeNext(store.get(PENDING_NEXT_COOKIE)?.value);

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${await origin()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error && isRateLimited(error)) return { error: TOO_MANY };
  return { message: "Sent. Check your inbox." };
}

export async function updatePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = resetSchema.safeParse({
    password: field(formData, "password"),
    confirm: field(formData, "confirm"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  if (await isPasswordPwned(parsed.data.password)) {
    return { fieldErrors: { password: BREACHED } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    if (error.code === "same_password") {
      return {
        fieldErrors: { password: "Choose a password you haven't used before." },
      };
    }
    if (error.code === "weak_password") {
      return { fieldErrors: { password: "Choose a stronger password." } };
    }
    return {
      error: "We couldn't change your password. Request a new reset link.",
    };
  }

  await supabase.auth.signOut();
  redirect("/login?reset=1");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function signOutEverywhereAction() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/login");
}
