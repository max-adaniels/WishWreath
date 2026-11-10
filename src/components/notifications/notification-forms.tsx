"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Select } from "@/components/ui/select";
import {
  unsubscribeAction,
  updateEmailPrefAction,
} from "@/lib/notifications/actions";

export function EmailPrefForm({
  current,
}: {
  current: "instant" | "daily" | "off";
}) {
  const [state, action] = useActionState(updateEmailPrefAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage error={state?.error} message={state?.message} />
      <Select
        label="Email me when a gift is bought"
        name="pref"
        defaultValue={current}
      >
        <option value="daily">Once a day, in a summary</option>
        <option value="instant">Straight away</option>
        <option value="off">Never</option>
      </Select>
      <SubmitButton pendingText="Saving…">Save</SubmitButton>
    </form>
  );
}

export function UnsubscribeForm({ token }: { token: string }) {
  const [state, action] = useActionState(unsubscribeAction, undefined);
  if (state?.message) return <FormMessage message={state.message} />;
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <FormMessage error={state?.error} />
      <SubmitButton pendingText="Working…">Stop these emails</SubmitButton>
    </form>
  );
}
