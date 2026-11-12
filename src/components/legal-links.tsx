import Link from "next/link";

/** Small footer row linking to the two legal pages. */
export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={`flex gap-4 text-sm ${className}`}>
      <Link
        href="/privacy"
        className="inline-flex min-h-11 items-center font-semibold text-pine underline"
      >
        Privacy Notice
      </Link>
      <Link
        href="/terms"
        className="inline-flex min-h-11 items-center font-semibold text-pine underline"
      >
        Terms of Use
      </Link>
    </nav>
  );
}
