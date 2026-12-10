/**
 * The demo seed writes made-up users straight into the database with the service-role key.
 * It must never reach the hosted project the families use, so it only accepts a local stack.
 */
export function assertLocalSupabase(url: string): void {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    // Not a URL at all: falls through to the refusal below.
  }
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error(
      `Refusing to seed a non-local Supabase: ${host || url || "(empty)"}`,
    );
  }
}
