import { createBrowserClient } from "@supabase/ssr";
import { cookieOptions, supabaseEnv } from "./config";

/** Supabase client for the browser (used only for live updates). Same cookie settings as the server. */
export function createBrowserSupabase() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key, { cookieOptions });
}
