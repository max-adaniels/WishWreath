import clsx from "clsx";
import { AlertCircle } from "lucide-react";
import { useId, type TextareaHTMLAttributes } from "react";

export type TextareaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "id"
> & {
  label: string;
  error?: string;
  helper?: string;
};

export function Textarea({
  label,
  error,
  helper,
  className,
  ...props
}: TextareaProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errId = `${id}-err`;
  const describedBy =
    [error ? errId : null, helper ? helpId : null].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={clsx(
          "rounded-xl border bg-surface px-3 py-2 text-base text-ink",
          error ? "border-error" : "border-border",
          className,
        )}
        {...props}
      />
      {helper && !error && (
        <p id={helpId} className="text-sm text-ink-muted">
          {helper}
        </p>
      )}
      {error && (
        <p id={errId} className="flex items-center gap-1 text-sm text-error">
          <AlertCircle size={16} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
