import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** A clear "go back" button for the top of every page that sits below another. */
export function BackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="mb-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface py-1 pl-3 pr-4 text-base font-semibold text-pine"
    >
      <ArrowLeft size={20} aria-hidden="true" />
      {children}
    </Link>
  );
}
