import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";

export const metadata = { title: "Page not found · Wishwreath" };

export default function NotFound() {
  return (
    <main
      id="main"
      className="mx-auto max-w-[480px] px-4 py-16 text-center sm:px-6"
    >
      <p className="font-display text-5xl font-bold text-pine">404</p>
      <h1 className="mt-4 text-[28px] font-semibold leading-[34px]">
        We can&apos;t find that page
      </h1>
      <p className="mt-2 text-ink-muted">
        The link may be old, or you may not be in that Circle. Your Circles are
        one tap away.
      </p>
      <div className="mt-6 flex flex-col gap-3">
        <ButtonLink href="/circles" fullWidth>
          Go to my Circles
        </ButtonLink>
        <Link href="/" className="font-semibold text-pine underline">
          Go to the start page
        </Link>
      </div>
    </main>
  );
}
