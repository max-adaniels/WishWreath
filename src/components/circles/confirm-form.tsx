"use client";

import { useState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";

type Props = {
  /** Text on the button that opens the confirmation. */
  triggerLabel: string;
  title: string;
  description: string;
  confirmLabel: string;
  /** Server action run when the person confirms. Return { error } to keep the dialog open. */
  action: (
    formData: FormData,
  ) =>
    | void
    | { error?: string; message?: string }
    | Promise<void | { error?: string; message?: string }>;
  /** Hidden values sent with the action (ids). */
  fields: Record<string, string>;
  destructive?: boolean;
  /** Small buttons for table rows. */
  compact?: boolean;
};

/** Two-step action: the first button only opens a question, nothing happens until they confirm. */
export function ConfirmForm({
  triggerLabel,
  title,
  description,
  confirmLabel,
  action,
  fields,
  destructive = true,
  compact = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const toast = useToast();

  function close() {
    setOpen(false);
    setError(undefined);
  }

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => setOpen(true)}
        className={compact ? "h-11 px-3 text-sm" : undefined}
      >
        {triggerLabel}
      </Button>
      <Sheet open={open} onClose={close} title={title}>
        <p className="mb-4 text-ink-muted">{description}</p>
        <form
          action={async (fd) => {
            const result = await action(fd);
            if (result && result.error) {
              setError(result.error);
              return;
            }
            if (result && result.message) toast.show(result.message);
            close();
          }}
          className="flex flex-col gap-3"
        >
          <FormMessage error={error} />
          {Object.entries(fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <Button
            type="submit"
            variant={destructive ? "destructive" : "primary"}
            fullWidth
          >
            {confirmLabel}
          </Button>
          <Button variant="secondary" fullWidth onClick={close}>
            Cancel
          </Button>
        </form>
      </Sheet>
    </>
  );
}
