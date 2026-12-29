import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export function Icon({
  children,
  className,
  tone = "blue",
}: {
  children: ReactNode;
  className?: string;
  tone?: "blue" | "green" | "neutral";
}) {
  const toneClass =
    tone === "green"
      ? "border-green-100 bg-green-50 text-green-700"
      : tone === "neutral"
        ? "border-ink-200 bg-ink-50 text-ink-600"
        : "border-blue-100 bg-blue-50 text-blue-700";
  return (
    <span
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-xl border text-body-sm font-semibold",
        toneClass,
        className,
      )}
    >
      {children}
    </span>
  );
}