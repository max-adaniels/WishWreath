import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/supabase/config";

/**
 * Checks a password for a sensitive step (change email, delete account, hand over a Circle).
 *
 * It uses a throwaway client that keeps no session, so the person's real session, and its
 * sign-in level (including two-factor), is never replaced by the check.
 */
export async function verifyPassword(
  email: string,
  password: string,
): Promise<boolean> {
  if (!email || !password) return false;
  const { url, key } = supabaseEnv();
  const probe = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await probe.auth.signInWithPassword({ email, password });
  return !error;
}
