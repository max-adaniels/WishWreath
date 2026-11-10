import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "destructive";

const styles: Record<Variant, string> = {
  primary: "bg-pine text-on-pine hover:bg-pine-hover",
  secondary:
    "bg-surface text-pine border-[1.5px] border-pine hover:bg-surface-alt",
  destructive: "bg-error text-on-error hover:opacity-90",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  fullWidth?: boolean;
};

export function Button({
  variant = "primary",
  fullWidth = false,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(
        "inline-flex h-12 min-w-11 items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        styles[variant],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    />
  );
}
