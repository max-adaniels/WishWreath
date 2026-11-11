import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Full-access client for background jobs (sending emails). It ignores row-level security,
 * so it is used only on the server, only for the outbox, and never for anything a visitor asks for.
 * Returns null when the secret key has not been set, so the rest of the app keeps working.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
