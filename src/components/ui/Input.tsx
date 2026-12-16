import { cn } from "@/lib/cn";
import type { InputHTMLAttributes } from "react";

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-xs border border-ink-300 bg-surface px-3 text-body text-ink-950 placeholder:text-ink-400 focus:border-primary focus:outline-none disabled:border-ink-200 disabled:bg-ink-100 disabled:text-ink-400",
        className,
      )}
      {...props}
    />
  );
}