"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Input } from "@/components/ui/input";
import { joinByCodeAction } from "@/lib/circles/actions";
import { formatCode } from "@/lib/circles/invite";

/** Type the 8-digit code. It shows as "1234 5678" while typing and accepts pasted spaces or dashes. */
export function JoinCodeForm() {
  const [state, action] = useActionState(joinByCodeAction, undefined);
  const [code, setCode] = useState("");
  const shown =
    state?.values?.code !== undefined && code === ""
      ? formatCode(state.values.code)
      : code;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage error={state?.error} />
      <Input
        label="Circle code"
        name="code"
        value={shown}
        onChange={(e) => setCode(formatCode(e.target.value))}
        error={state?.fieldErrors?.code}
        helper="The 8 digits the Circle owner gave you."
        inputMode="numeric"
        autoComplete="off"
        placeholder="1234 5678"
        className="text-center font-mono text-2xl tracking-widest"
        required
      />
      <SubmitButton pendingText="Joining…">Join Circle</SubmitButton>
    </form>
  );
}
