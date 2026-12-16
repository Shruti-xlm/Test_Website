import { cn } from "@/lib/cn";

export function Avatar({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  const initials = label
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-xs border border-ink-200 bg-ink-50 text-micro font-bold text-ink-700",
        className,
      )}
      aria-hidden
    >
      {initials || "?"}
    </span>
  );
}