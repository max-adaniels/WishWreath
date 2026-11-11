import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { needsSecondStep } from "./second-step";

/**
 * True when it is safe to run a sensitive action as this user: either they have no two-factor,
 * or this session has already entered the code. Server actions can be called directly, without
 * visiting a page, so the page-level redirect alone is not enough for things like deleting an account.
 */
export async function secondStepDone(
  supabase: SupabaseClient,
  user: User,
): Promise<boolean> {
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return !needsSecondStep(user.factors, data?.currentLevel);
}
