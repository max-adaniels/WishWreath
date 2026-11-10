import clsx from "clsx";
import { AlertCircle } from "lucide-react";
import { useId, type SelectHTMLAttributes } from "react";

export type SelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "id"
> & {
  label: string;
  error?: string;
};

export function Select({
  label,
  error,
  className,
  children,
  ...props
}: SelectProps) {
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errId : undefined}
        className={clsx(
          "h-12 rounded-xl border bg-surface px-3 text-base text-ink",
          error ? "border-error" : "border-border",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errId} className="flex items-center gap-1 text-sm text-error">
          <AlertCircle size={16} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
