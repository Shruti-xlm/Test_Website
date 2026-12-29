import { cn } from "@/lib/cn";
import type { InputHTMLAttributes } from "react";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "transition-ui h-12 w-full rounded-[var(--radius-sm)] border border-ink-200 bg-surface px-3 text-[0.9375rem] text-ink-950 placeholder:text-ink-500 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:border-ink-200 disabled:bg-ink-100 disabled:text-ink-400",
        className,
      )}
      {...props}
    />
  );
}