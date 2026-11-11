"use client";

import { Check, Undo2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { markBoughtAction, unmarkBoughtAction } from "@/lib/purchases/actions";

type Props = {
  circleId: string;
  itemId: string;
  itemTitle: string;
  /** "buy" shows "I bought this"; "undo" shows "Undo" (only for the person who bought it). */
  mode: "buy" | "undo";
};

export function BoughtButton({ circleId, itemId, itemTitle, mode }: Props) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | undefined>();

  function run() {
    setError(undefined);
    const fd = new FormData();
    fd.set("circleId", circleId);
    fd.set("itemId", itemId);
    start(async () => {
      const result =
        mode === "buy"
          ? await markBoughtAction(fd)
          : await unmarkBoughtAction(fd);
      if (result.error) setError(result.error);
      else if (result.message) toast.show(result.message);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant={mode === "buy" ? "primary" : "secondary"}
        onClick={run}
        disabled={pending}
        aria-label={
          mode === "buy"
            ? `Mark ${itemTitle} as bought`
            : `Undo: I did not buy ${itemTitle}`
        }
        className="h-11 px-4 text-sm"
      >
        {mode === "buy" ? (
          <Check size={16} aria-hidden="true" />
        ) : (
          <Undo2 size={16} aria-hidden="true" />
        )}
        {pending ? "Saving…" : mode === "buy" ? "I bought this" : "Undo"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
