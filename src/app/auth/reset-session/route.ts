import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Clears a session the server has stopped accepting, then asks the person to sign in again. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  // "local" only ends this browser's session; other devices stay signed in.
  await supabase.auth.signOut({ scope: "local" });

  const target = new URL("/login", request.nextUrl.origin);
  target.searchParams.set("error", "session");
  return NextResponse.redirect(target);
}
