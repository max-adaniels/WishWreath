import clsx from "clsx";
import { AlertCircle } from "lucide-react";
import { useId, type InputHTMLAttributes } from "react";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  error?: string;
  helper?: string;
};

export function Input({
  label,
  error,
  helper,
  className,
  ...props
}: InputProps) {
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
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={clsx(
          "h-12 rounded-xl border bg-surface px-3 text-base text-ink",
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
