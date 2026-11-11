import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { FormMessage } from "@/components/auth/form-message";
import { safeNext } from "@/lib/auth/redirect";

export const metadata = { title: "Sign in · Wishwreath" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; reset?: string }>;
}) {
  const { next, error, reset } = await searchParams;
  const safe = safeNext(next);
  return (
    <>
      <h1 className="mb-6 text-[28px] font-semibold leading-[34px]">Sign in</h1>
      {error === "link" && (
        <div className="mb-4">
          <FormMessage error="That link has expired or was already used. Please request a new one." />
        </div>
      )}
      <LoginForm
        next={safe}
        notice={
          reset
            ? "Your password was changed. Sign in with your new password."
            : error === "session"
              ? "Your session ended, so please sign in again."
              : undefined
        }
      />
      <p className="mt-6 text-sm">
        New here?{" "}
        <Link
          href={
            safe === "/circles"
              ? "/signup"
              : `/signup?next=${encodeURIComponent(safe)}`
          }
          className="font-semibold text-pine underline"
        >
          Create an account
        </Link>
      </p>
    </>
  );
}
