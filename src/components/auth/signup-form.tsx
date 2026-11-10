"use client";

import { useActionState, useState } from "react";
import { signUpAction } from "@/lib/auth/actions";
import { Input } from "@/components/ui/input";
import { FormMessage } from "./form-message";
import { PasswordInput } from "./password-input";
import { SubmitButton } from "./submit-button";

export function SignUpForm({ next }: { next: string }) {
  const [state, action] = useActionState(signUpAction, undefined);
  const [show, setShow] = useState(false);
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
        showToggle={false}
        visible={show}
        required
      />
      <PasswordInput
        label="Confirm password"
        name="confirm"
        autoComplete="new-password"
        error={state?.fieldErrors?.confirm}
        showToggle={false}
        visible={show}
        required
      />
      <label className="flex items-center gap-2 text-sm text-ink-muted">
        <input
          type="checkbox"
          checked={show}
          onChange={(e) => setShow(e.target.checked)}
          className="h-4 w-4"
        />
        Show passwords
      </label>
      <SubmitButton pendingText="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
