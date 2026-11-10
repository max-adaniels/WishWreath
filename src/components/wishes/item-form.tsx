"use client";

import { Plus, Trash2 } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { saveWishAction } from "@/lib/wishes/actions";
import { CATEGORIES, type CategoryKey } from "@/lib/wishes/categories";
import { MAX_LINKS } from "@/lib/wishes/links";
import { centsToInput } from "@/lib/wishes/price";

export type EditableItem = {
  id: string;
  category: CategoryKey;
  title: string;
  note: string | null;
  price_cents: number | null;
  item_links: { url: string; label: string | null }[];
};

type LinkRow = { key: number; url: string; label: string };

type Props = {
  circleId: string;
  item?: EditableItem;
  defaultCategory: CategoryKey;
  /** Called after a successful save so the dialog can close. */
  onSaved: () => void;
};

/** Add or edit one wish. Fields are controlled so a validation error never wipes what was typed. */
export function ItemForm({ circleId, item, defaultCategory, onSaved }: Props) {
  const [state, action] = useActionState(saveWishAction, undefined);
  const toast = useToast();
  const nextKey = useRef(1);

  const [title, setTitle] = useState(item?.title ?? "");
  const [category, setCategory] = useState<CategoryKey>(
    item?.category ?? defaultCategory,
  );
  const [note, setNote] = useState(item?.note ?? "");
  const [price, setPrice] = useState(centsToInput(item?.price_cents ?? null));
  const [links, setLinks] = useState<LinkRow[]>(
    item?.item_links.length
      ? item.item_links.map((l, i) => ({
          key: i,
          url: l.url,
          label: l.label ?? "",
        }))
      : [{ key: 0, url: "", label: "" }],
  );

  useEffect(() => {
    if (state?.message) {
      toast.show(state.message);
      onSaved();
    }
    // Only react to a new result from the server.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const setLink = (key: number, patch: Partial<LinkRow>) =>
    setLinks((rows) =>
      rows.map((r) => (r.key === key ? { ...r, ...patch } : r)),
    );

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="circleId" value={circleId} />
      {item && <input type="hidden" name="itemId" value={item.id} />}
      <FormMessage error={state?.error} />

      <Input
        label="What would you like?"
        name="title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={state?.fieldErrors?.title}
        autoComplete="off"
        required
      />

      <Select
        label="Category"
        name="category"
        value={category}
        onChange={(e) => setCategory(e.target.value as CategoryKey)}
        error={state?.fieldErrors?.category}
      >
        {CATEGORIES.map((c) => (
          <option key={c.key} value={c.key}>
            {c.label}
          </option>
        ))}
      </Select>

      <Textarea
        label="Note (optional)"
        name="note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        error={state?.fieldErrors?.note}
        helper="Size, colour, anything that helps."
      />

      <Input
        label="Estimated price in rand (optional)"
        name="price"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        error={state?.fieldErrors?.price}
        inputMode="decimal"
        autoComplete="off"
      />

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-semibold">
          Links (optional, up to {MAX_LINKS})
        </legend>
        {links.map((row, i) => (
          <div
            key={row.key}
            className="flex flex-col gap-2 rounded-xl bg-surface-alt p-3"
          >
            <Input
              label={`Link ${i + 1} address`}
              name="linkUrl"
              value={row.url}
              onChange={(e) => setLink(row.key, { url: e.target.value })}
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
            />
            <Input
              label={`Link ${i + 1} label (optional)`}
              name="linkLabel"
              value={row.label}
              onChange={(e) => setLink(row.key, { label: e.target.value })}
              autoComplete="off"
            />
            <Button
              variant="secondary"
              onClick={() =>
                setLinks((rows) => rows.filter((r) => r.key !== row.key))
              }
              aria-label={`Remove link ${i + 1}`}
              className="self-start"
            >
              <Trash2 size={18} aria-hidden="true" />
              Remove
            </Button>
          </div>
        ))}
        {state?.fieldErrors?.links && (
          <p role="alert" className="text-sm text-error">
            {state.fieldErrors.links}
          </p>
        )}
        <Button
          variant="secondary"
          disabled={links.length >= MAX_LINKS}
          onClick={() =>
            setLinks((rows) => [
              ...rows,
              { key: nextKey.current++ + 1000, url: "", label: "" },
            ])
          }
        >
          <Plus size={18} aria-hidden="true" />
          Add another link
        </Button>
      </fieldset>

      <SubmitButton pendingText="Saving…">
        {item ? "Save changes" : "Add to my list"}
      </SubmitButton>
    </form>
  );
}
