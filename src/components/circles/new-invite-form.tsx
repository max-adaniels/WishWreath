"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Select } from "@/components/ui/select";
import { createInviteAction } from "@/lib/circles/actions";
import { EXPIRY_CHOICES, MAX_USES_CHOICES } from "@/lib/circles/invite";
import { CopyCode } from "./copy-code";
import { CopyLink } from "./copy-link";

export function NewInviteForm({
  circleId,
  circleName,
}: {
  circleId: string;
  circleName: string;
}) {
  const [state, action] = useActionState(createInviteAction, undefined);
  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="circleId" value={circleId} />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Expires after" name="days" defaultValue="7">
            {EXPIRY_CHOICES.map((c) => (
              <option key={c.days} value={c.days}>
                {c.label}
              </option>
            ))}
          </Select>
          <Select label="People who can join" name="maxUses" defaultValue="20">
            {MAX_USES_CHOICES.map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "1 person" : `${n} people`}
              </option>
            ))}
          </Select>
        </div>
        <SubmitButton pendingText="Creating…">New invite</SubmitButton>
      </form>
      <FormMessage error={state?.error} message={state?.message} />
      {state?.values?.code && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">
            Code: tell people to choose “Join with a code”
          </p>
          <CopyCode code={state.values.code} large />
        </div>
      )}
      {state?.values?.link && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Or send this link</p>
          <CopyLink
            link={state.values.link}
            shareText={`Join our family gift Circle “${circleName}” on Wishwreath`}
          />
        </div>
      )}
    </div>
  );
}
