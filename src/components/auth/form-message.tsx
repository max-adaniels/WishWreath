import { AlertCircle, CheckCircle2 } from "lucide-react";

/** Form-level feedback. Announced to screen readers when it appears. */
export function FormMessage({
  error,
  message,
}: {
  error?: string;
  message?: string;
}) {
  if (error) {
    return (
      <p
        role="alert"
        className="flex items-start gap-2 rounded-xl border border-error p-3 text-sm text-error"
      >
        <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        {error}
      </p>
    );
  }
  if (message) {
    return (
      <p
        role="status"
        className="flex items-start gap-2 rounded-xl bg-sage p-3 text-sm text-ink"
      >
        <CheckCircle2
          size={18}
          className="mt-0.5 shrink-0 text-success"
          aria-hidden="true"
        />
        {message}
      </p>
    );
  }
  return null;
}
