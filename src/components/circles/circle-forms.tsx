"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  createCircleAction,
  deleteCircleAction,
  joinCircleAction,
  renameCircleAction,
  transferOwnershipAction,
} from "@/lib/circles/actions";

export function CreateCircleForm() {
  const [state, action] = useActionState(createCircleAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage error={state?.error} />
      <Input
        label="Circle name"
        name="name"
        defaultValue={state?.values?.name}
        error={state?.fieldErrors?.name}
        helper="For example: Smith Family or Grandma's house."
        autoComplete="off"
        required
      />
      <SubmitButton pendingText="Creating…">Create Circle</SubmitButton>
    </form>
  );
}

export function RenameForm({
  circleId,
  name,
}: {
  circleId: string;
  name: string;
}) {
  const [state, action] = useActionState(renameCircleAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="circleId" value={circleId} />
      <FormMessage error={state?.error} message={state?.message} />
      <Input
        label="Circle name"
        name="name"
        defaultValue={state?.values?.name ?? name}
        error={state?.fieldErrors?.name}
        autoComplete="off"
        required
      />
      <SubmitButton pendingText="Saving…">Save name</SubmitButton>
    </form>
  );
}

export function JoinForm({
  token,
  circleName,
}: {
  token: string;
  circleName: string;
}) {
  const [state, action] = useActionState(joinCircleAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <FormMessage error={state?.error} />
      <SubmitButton pendingText="Joining…">{`Join ${circleName}`}</SubmitButton>
    </form>
  );
}

export function TransferForm({
  circleId,
  members,
}: {
  circleId: string;
  members: { id: string; name: string }[];
}) {
  const [state, action] = useActionState(transferOwnershipAction, undefined);
  if (members.length === 0) {
    return (
      <p className="text-ink-muted">
        You can hand the Circle to someone once another person has joined.
      </p>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="circleId" value={circleId} />
      <FormMessage error={state?.error} />
      <Select
        label="New owner"
        name="newOwner"
        defaultValue=""
        error={state?.fieldErrors?.newOwner}
      >
        <option value="" disabled>
          Choose a member
        </option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </Select>
      <PasswordInput
        label="Your password"
        name="password"
        autoComplete="current-password"
        error={state?.fieldErrors?.password}
        helper="We ask again because this can't be undone by you."
        required
      />
      <SubmitButton pendingText="Handing over…">
        Hand over the Circle
      </SubmitButton>
    </form>
  );
}

export function DeleteCircleForm({
  circleId,
  circleName,
}: {
  circleId: string;
  circleName: string;
}) {
  const [state, action] = useActionState(deleteCircleAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="circleId" value={circleId} />
      <FormMessage error={state?.error} />
      <Input
        label={`Type “${circleName}” to confirm`}
        name="confirmName"
        error={state?.fieldErrors?.confirmName}
        autoComplete="off"
        required
      />
      <SubmitButton pendingText="Deleting…">
        Delete this Circle for everyone
      </SubmitButton>
    </form>
  );
}
