import { cn } from "@/lib/cn";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  inverse = false,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  inverse?: boolean;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mb-8 max-w-3xl space-y-3 md:mb-11",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow && (
        <p className={cn("ds-eyebrow", inverse ? "text-white/70" : "text-ink-500")}>
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          "text-section-title font-light tracking-display text-balance text-pretty md:text-[1.875rem]",
          inverse ? "text-on-primary" : "text-ink-950",
        )}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={cn(
            "text-body-lg leading-relaxed text-pretty",
            inverse ? "text-on-primary/85" : "text-ink-600",
            align === "center" ? "mx-auto max-w-2xl" : "ds-prose-measure-wide",
          )}
        >
          {subtitle}
        </p>
      )}
    </header>
  );
}