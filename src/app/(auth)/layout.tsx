import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

/** Shared frame for sign-up, login, verify and reset pages: ribbon stripe + centred card. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div
        aria-hidden="true"
        className="h-1 bg-[repeating-linear-gradient(90deg,var(--pine)_0_24px,var(--cranberry)_24px_48px)]"
      />
      <main
        id="main"
        className="mx-auto w-full max-w-[480px] px-4 py-10 sm:px-6"
      >
        <p className="mb-6 font-display text-2xl font-bold text-pine">
          Wishwreath
        </p>
        <Card className="p-6">{children}</Card>
      </main>
    </>
  );
}
