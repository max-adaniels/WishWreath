"use client";

import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type { CategoryKey } from "@/lib/wishes/categories";
import { ItemForm, type EditableItem } from "./item-form";

type Props = {
  circleId: string;
  defaultCategory: CategoryKey;
  /** Present when editing; absent when adding. */
  item?: EditableItem;
  /** Accessible label such as "Add to Want" or "Edit Blue scarf". */
  label: string;
  compact?: boolean;
};

/** A button that opens the add/edit form in a sheet. The form is mounted only while open, so it starts fresh each time. */
export function ItemDialog({
  circleId,
  defaultCategory,
  item,
  label,
  compact,
}: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => setOpen(true)}
        aria-label={label}
        className={compact ? "h-11 px-3 text-sm" : undefined}
      >
        {item ? (
          <Pencil size={16} aria-hidden="true" />
        ) : (
          <Plus size={18} aria-hidden="true" />
        )}
        {item ? "Edit" : "Add"}
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={item ? "Edit item" : "Add an item"}
      >
        {open && (
          <ItemForm
            circleId={circleId}
            item={item}
            defaultCategory={defaultCategory}
            onSaved={() => setOpen(false)}
          />
        )}
      </Sheet>
    </>
  );
}
