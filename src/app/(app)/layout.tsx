import Link from "next/link";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";

/** Frame for signed-in pages: title on the left, account avatar (initials) on the right. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };
  const name = profile?.display_name ?? user?.email?.split("@")[0] ?? "Me";
  const initials = name
    .split(/\s+/)
    .map((p: string) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
        <Link
          href="/circles"
          className="font-display text-xl font-bold text-pine"
        >
          Wishwreath
        </Link>
        <Link
          href="/account"
          aria-label={`Account: ${name}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-pine text-sm font-semibold text-on-pine"
        >
          {initials}
        </Link>
      </header>
      <main
        id="main"
        className="mx-auto w-full max-w-[960px] px-4 py-8 sm:px-6"
      >
        {children}
      </main>
    </>
  );
}
