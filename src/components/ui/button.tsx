import clsx from "clsx";
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";

type Variant = "primary" | "secondary" | "destructive" | "gold" | "ghost";

const styles: Record<Variant, string> = {
  primary:
    "bg-pine text-on-pine shadow-[0_2px_0_var(--pine-hover),0_8px_16px_-8px_var(--pine)] hover:bg-pine-hover",
  secondary:
    "bg-surface text-pine border-[1.5px] border-pine hover:bg-surface-alt",
  destructive: "bg-error text-on-error hover:opacity-90",
  /** For dark backgrounds: foil-gold. */
  gold: "bg-foil text-[#2a1c04] shadow-[0_2px_0_#a97a1e,0_10px_20px_-8px_rgb(230_185_87/0.6)] hover:brightness-105",
  /** For dark backgrounds: outlined. */
  ghost: "border-[1.5px] border-white/45 text-on-night hover:bg-white/10",
};

export function buttonClasses(variant: Variant = "primary", fullWidth = false) {
  return clsx(
    "inline-flex h-12 min-w-11 items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition-all duration-150 active:translate-y-px active:shadow-none disabled:cursor-not-allowed disabled:opacity-40",
    styles[variant],
    fullWidth && "w-full",
  );
}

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
      className={clsx(buttonClasses(variant, fullWidth), className)}
      {...props}
    />
  );
}

export type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: Variant;
  fullWidth?: boolean;
};

/** A link that looks like a button (for navigation, not actions). */
export function ButtonLink({
  variant = "primary",
  fullWidth = false,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={clsx(buttonClasses(variant, fullWidth), className)}
      {...props}
    />
  );
}
