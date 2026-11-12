import Link from "next/link";
import type { ReactNode } from "react";
import { Wreath } from "@/components/brand/wreath";
import { LegalLinks } from "@/components/legal-links";
import { Card } from "@/components/ui/card";

/** Shared frame for sign-up, login, verify and reset pages: night band with the wreath, card overlapping it. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="night px-4 pb-16 safe-top sm:px-6">
        <Link
          href="/"
          className="relative mx-auto flex w-full max-w-[480px] items-center gap-3"
        >
          <Wreath size={52} />
          <span className="foil-text font-display text-2xl font-bold">
            Wishwreath
          </span>
        </Link>
      </header>
      <main
        id="main"
        className="relative mx-auto -mt-8 w-full max-w-[480px] px-4 pb-12 sm:px-6"
      >
        <Card className="p-6">{children}</Card>
        <LegalLinks className="mt-2 justify-center" />
      </main>
    </>
  );
}
