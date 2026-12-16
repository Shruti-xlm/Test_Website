import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

type Tone = "neutral" | "info" | "success" | "warning" | "critical";

const toneClass: Record<Tone, string> = {
  neutral: "bg-ink-100 text-ink-600",
  info: "bg-blue-50 text-blue-700",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  critical: "bg-error-bg text-error",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-xs px-2 py-0.5 text-micro font-bold uppercase tracking-eyebrow",
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}