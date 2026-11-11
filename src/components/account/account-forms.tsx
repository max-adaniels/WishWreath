"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import {
  changeEmailAction,
  changePasswordAction,
  deleteAccountAction,
  updateNameAction,
} from "@/lib/account/actions";

export function NameForm({ name }: { name: string }) {
  const [state, action] = useActionState(updateNameAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage error={state?.error} message={state?.message} />
      <Input
        label="Your name"
        name="name"
        defaultValue={state?.values?.name ?? name}
        error={state?.fieldErrors?.name}
        helper="Shown to your family in your Circles."
        autoComplete="name"
        required
      />
      <SubmitButton pendingText="Saving…">Save name</SubmitButton>
    </form>
  );
}

export function EmailForm({ email }: { email: string }) {
  const [state, action] = useActionState(changeEmailAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <p className="text-sm text-ink-muted">
        Current address: <span className="font-semibold text-ink">{email}</span>
      </p>
      <FormMessage error={state?.error} message={state?.message} />
      <Input
        label="New email address"
        name="email"
        type="email"
        defaultValue={state?.values?.email}
        error={state?.fieldErrors?.email}
        autoComplete="email"
        inputMode="email"
        required
      />
      <PasswordInput
        label="Your password"
        name="password"
        autoComplete="current-password"
        error={state?.fieldErrors?.password}
        helper="We ask because changing your email is a sensitive step."
        required
      />
      <SubmitButton pendingText="Sending…">Change email</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage error={state?.error} message={state?.message} />
      <PasswordInput
        label="Current password"
        name="current"
        autoComplete="current-password"
        error={state?.fieldErrors?.current}
        required
      />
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
      <SubmitButton pendingText="Saving…">Change password</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteAccountAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage error={state?.error} />
      <PasswordInput
        label="Your password"
        name="password"
        autoComplete="current-password"
        error={state?.fieldErrors?.password}
        helper="Enter it to confirm. This can't be undone."
        required
      />
      <SubmitButton pendingText="Deleting…">
        Delete my account permanently
      </SubmitButton>
    </form>
  );
}
