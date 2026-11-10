"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";

type Props = {
  /** Text on the button that opens the confirmation. */
  triggerLabel: string;
  title: string;
  description: string;
  confirmLabel: string;
  /** Server action run when the person confirms. */
  action: (formData: FormData) => void | Promise<void>;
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
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => setOpen(true)}
        className={compact ? "h-11 px-3 text-sm" : undefined}
      >
        {triggerLabel}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <p className="mb-4 text-ink-muted">{description}</p>
        <form
          action={async (fd) => {
            await action(fd);
            setOpen(false);
          }}
          className="flex flex-col gap-3"
        >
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
          <Button variant="secondary" fullWidth onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </form>
      </Sheet>
    </>
  );
}
