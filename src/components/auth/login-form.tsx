"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction } from "@/lib/auth/actions";
import { Input } from "@/components/ui/input";
import { FormMessage } from "./form-message";
import { PasswordInput } from "./password-input";
import { SubmitButton } from "./submit-button";

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action] = useActionState(signInAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage
        error={state?.error}
        message={state?.error ? undefined : notice}
      />
      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={state?.values?.email}
        error={state?.fieldErrors?.email}
        required
      />
      <PasswordInput
        label="Password"
        name="password"
        autoComplete="current-password"
        error={state?.fieldErrors?.password}
        required
      />
      <Link
        href="/forgot-password"
        className="text-sm font-semibold text-pine underline"
      >
        Forgot password?
      </Link>
      <SubmitButton pendingText="Signing in…">Sign in</SubmitButton>
    </form>
  );
}
