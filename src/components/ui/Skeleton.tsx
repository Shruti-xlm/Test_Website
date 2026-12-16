import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "block animate-pulse rounded-xs bg-ink-100",
        className,
      )}
      aria-hidden
    />
  );
}