import Link from "next/link";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata = { title: "Reset password · Wishwreath" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-[28px] font-semibold leading-[34px]">
        Reset your password
      </h1>
      <p className="mt-2 mb-6 text-ink-muted">
        Enter your email and we&apos;ll send you a link to choose a new
        password.
      </p>
      <ForgotForm />
      <p className="mt-6 text-sm">
        <Link href="/login" className="font-semibold text-pine underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
