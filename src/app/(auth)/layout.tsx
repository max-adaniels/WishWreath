import Link from "next/link";
import type { ReactNode } from "react";
import { Snow, Wreath } from "@/components/brand/wreath";
import { Card } from "@/components/ui/card";

/** Shared frame for sign-up, login, verify and reset pages: night band with the wreath, card overlapping it. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="night relative overflow-hidden px-4 pb-16 pt-6 sm:px-6">
        <Snow />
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
        <Card className="p-6 shadow-[0_20px_40px_-20px_rgb(15_43_35/0.45)]">
          {children}
        </Card>
      </main>
    </>
  );
}
