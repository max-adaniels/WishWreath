"use client";

import { useActionState, useEffect, useState } from "react";
import { resendConfirmationAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { FormMessage } from "./form-message";

const COOLDOWN_SECONDS = 60;

export function ResendButton() {
  const [state, action, pending] = useActionState(
    async () => resendConfirmationAction(),
    undefined,
  );
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (state?.message) setLeft(COOLDOWN_SECONDS);
  }, [state]);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  return (
    <form action={action} className="flex flex-col gap-3">
      <FormMessage error={state?.error} message={state?.message} />
      <Button
        type="submit"
        variant="secondary"
        fullWidth
        disabled={pending || left > 0}
      >
        {left > 0 ? `Send again in ${left}s` : "Send the email again"}
      </Button>
    </form>
  );
}
