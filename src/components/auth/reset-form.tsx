"use client";

import { useActionState } from "react";
import { updatePasswordAction } from "@/lib/auth/actions";
import { FormMessage } from "./form-message";
import { PasswordInput } from "./password-input";
import { SubmitButton } from "./submit-button";

export function ResetForm() {
  const [state, action] = useActionState(updatePasswordAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage error={state?.error} />
      <PasswordInput
        label="New password"
        name="password"
        autoComplete="new-password"
        error={state?.fieldErrors?.password}
        helper="At least 8 characters."
        required
      />
      <PasswordInput
        label="Confirm new password"
        name="confirm"
        autoComplete="new-password"
        error={state?.fieldErrors?.confirm}
        required
      />
      <SubmitButton pendingText="Saving…">Save new password</SubmitButton>
    </form>
  );
}
