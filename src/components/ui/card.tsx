import clsx from "clsx";
import type { HTMLAttributes } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        "rounded-card bg-surface p-4 shadow-card dark:border dark:border-border",
        className,
      )}
      {...props}
    />
  );
}
