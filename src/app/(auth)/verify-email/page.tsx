import Link from "next/link";
import { ResendButton } from "@/components/auth/resend-button";

export const metadata = { title: "Check your inbox · Wishwreath" };

export default function VerifyEmailPage() {
  return (
    <>
      <h1 className="text-[28px] font-semibold leading-[34px]">
        Check your inbox
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        We&apos;ve sent you an email with a link to confirm your account. It can
        take a minute, and it&apos;s worth checking your spam folder.
      </p>
      <ResendButton />
      <p className="mt-6 text-sm">
        <Link href="/login" className="font-semibold text-pine underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
