import type { ReactNode } from "react";
import { BackLink } from "@/components/ui/back-link";

/** Plain reading layout for the Privacy Notice and Terms. Public: no sign-in needed. */
export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="mx-auto w-full max-w-[640px] px-4 py-8 sm:px-6">
      <BackLink href="/">Wishwreath</BackLink>
      {children}
    </main>
  );
}
