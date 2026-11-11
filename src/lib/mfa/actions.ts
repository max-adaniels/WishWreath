"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/auth/state";
import { safeNext } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";
import { secondStepDone } from "./guard";
import { parseAuthCode } from "./second-step";

const GENERIC = "Something went wrong. Please try again.";
const BAD_CODE = "That code isn't right. Check the app and try again.";

function field(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v : "";
}

export type EnrollmentStart =
  { factorId: string; qr: string; secret: string } | { error: string };

/** Starts setting up an authenticator app: returns the QR code and the typed-in key. */
export async function startEnrollmentAction(): Promise<EnrollmentStart> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !(await secondStepDone(supabase, user))) {
    return { error: "Please sign in again." };
  }

  // Clear any earlier, unfinished attempt so the new one doesn't clash with it.
  const { data: existing } = await supabase.auth.mfa.listFactors();
  for (const f of existing?.all ?? []) {
    if (f.factor_type === "totp" && f.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Authenticator ${Date.now()}`,
    issuer: "Wishwreath",
  });
  if (error || !data) {
    return {
      error:
        "Two-factor sign-in isn't available right now. Please try again later.",
    };
  }
  return {
    factorId: data.id,
    qr: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

/** Finishes setup: the person types the first code their app shows. */
export async function verifyEnrollmentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const code = parseAuthCode(field(formData, "code"));
  const factorId = field(formData, "factorId");
  if (!code)
    return { fieldErrors: { code: "Enter the 6 digits from your app" } };
  if (!factorId) return { error: GENERIC };

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code,
  });
  if (error) return { fieldErrors: { code: BAD_CODE } };

  revalidatePath("/account");
  return { message: "Two-factor sign-in is on." };
}

export async function cancelEnrollmentAction(factorId: string): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.mfa.unenroll({ factorId });
}

/** Turns it off. Needs a current code, so a borrowed, unlocked phone can't switch it off. */
export async function disableTwoFactorAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const code = parseAuthCode(field(formData, "code"));
  const factorId = field(formData, "factorId");
  if (!code)
    return { fieldErrors: { code: "Enter the 6 digits from your app" } };
  if (!factorId) return { error: GENERIC };

  const supabase = await createClient();
  const verified = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code,
  });
  if (verified.error) return { fieldErrors: { code: BAD_CODE } };

  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) return { error: GENERIC };

  revalidatePath("/account");
  return { message: "Two-factor sign-in is off." };
}

/** The second step of signing in. */
export async function verifyLoginCodeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const code = parseAuthCode(field(formData, "code"));
  if (!code)
    return { fieldErrors: { code: "Enter the 6 digits from your app" } };

  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.find((f) => f.status === "verified");
  if (!factor) return { error: GENERIC };

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code,
  });
  if (error) {
    return {
      fieldErrors: { code: BAD_CODE },
    };
  }
  redirect(safeNext(field(formData, "next")));
}
