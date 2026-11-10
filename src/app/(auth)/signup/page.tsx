import Link from "next/link";
import { SignUpForm } from "@/components/auth/signup-form";
import { safeNext } from "@/lib/auth/redirect";

export const metadata = { title: "Create account · Wishwreath" };

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safe = safeNext(next);
  return (
    <>
      <h1 className="text-[28px] font-semibold leading-[34px]">
        Create your account
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        You&apos;ll get an email to confirm it&apos;s you.
      </p>
      <SignUpForm next={safe} />
      <p className="mt-6 text-sm">
        Already have an account?{" "}
        <Link
          href={
            safe === "/circles"
              ? "/login"
              : `/login?next=${encodeURIComponent(safe)}`
          }
          className="font-semibold text-pine underline"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}
