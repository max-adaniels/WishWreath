"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

/** Bottom sheet on phones, centred modal from 640px. Native <dialog> gives focus trap and Esc. */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={() => {
        // Ignore the close event caused by our own dialog.close() when the parent closed us.
        if (openRef.current) onClose();
      }}
      aria-label={title}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-surface p-4 text-ink backdrop:bg-black/40 sm:m-auto sm:max-h-[90dvh] sm:max-w-[480px] sm:rounded-2xl"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[22px] font-semibold leading-7">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full"
        >
          <X size={24} aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
