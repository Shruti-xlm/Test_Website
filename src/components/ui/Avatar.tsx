import { cn } from "@/lib/cn";

export function Avatar({ label, className }: { label: string; className?: string }) {
  const initials = label
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-full border border-ink-200 bg-ink-50 text-body-sm font-semibold text-ink-700",
        className,
      )}
      aria-hidden
    >
      {initials}
    </span>
  );
}