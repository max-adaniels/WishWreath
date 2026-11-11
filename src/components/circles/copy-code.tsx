"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatCode } from "@/lib/circles/invite";

/** The 8-digit code as "1234 5678" with a Copy button. `large` is for the fresh-invite view. */
export function CopyCode({
  code,
  large = false,
}: {
  code: string;
  large?: boolean;
}) {
  const toast = useToast();
  const shown = formatCode(code);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      toast.show("Code copied");
    } catch {
      toast.show("Couldn't copy. Select the code and copy it by hand.");
    }
  }

  return (
    <div
      className={
        large
          ? "flex flex-col items-center gap-3 rounded-xl bg-sage p-4"
          : "flex items-center gap-2"
      }
    >
      <p
        aria-label={`Code ${code.split("").join(" ")}`}
        className={
          large
            ? "font-mono text-4xl font-bold tracking-widest text-pine"
            : "font-mono text-base font-semibold tracking-wider"
        }
      >
        {shown}
      </p>
      <Button
        variant="secondary"
        onClick={copy}
        className={large ? undefined : "h-11 px-3 text-sm"}
        aria-label={`Copy code ${code.split("").join(" ")}`}
      >
        <Copy size={16} aria-hidden="true" />
        Copy code
      </Button>
    </div>
  );
}
