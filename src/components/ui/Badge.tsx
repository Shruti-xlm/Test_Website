import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

type Tone = "neutral" | "info" | "success" | "warning" | "critical";

const toneClass: Record<Tone, string> = {
  neutral: "border border-ink-200/80 bg-ink-100 text-ink-600",
  info: "border border-blue-200/50 bg-blue-50 text-blue-800",
  success: "border border-green-100 bg-green-50 text-green-700",
  warning: "border border-amber-100 bg-warning-bg text-warning",
  critical: "border border-error/20 bg-error-bg text-error",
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
        "inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-body-sm font-medium",
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}