import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export function Icon({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-xs border border-ink-200 bg-ink-50 text-ink-600",
        className,
      )}
      aria-hidden={label ? undefined : true}
      aria-label={label}
    >
      {children}
    </span>
  );
}