"use client";

import { useActionState } from "react";
import { signUpAction } from "@/lib/auth/actions";
import { Input } from "@/components/ui/input";
import { FormMessage } from "./form-message";
import { PasswordInput } from "./password-input";
import { SubmitButton } from "./submit-button";

export function SignUpForm({ next }: { next: string }) {
  const [state, action] = useActionState(signUpAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage error={state?.error} />
      <Input
        label="Your name"
        name="name"
        autoComplete="name"
        defaultValue={state?.values?.name}
        error={state?.fieldErrors?.name}
        helper="Shown to your family in your Circles."
        required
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
        autoComplete="new-password"
        error={state?.fieldErrors?.password}
        helper="At least 8 characters."
        required
      />
      <SubmitButton pendingText="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
