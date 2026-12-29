import { CiAccentHeading, type CiAccent } from "@/components/ui/CiAccentHeading";
import { cn } from "@/lib/cn";

function titleToLines(
  title: string,
  accentLast: CiAccent = "navy",
): { text: string; accent?: CiAccent }[] | null {
  if (!title.includes("|")) return null;
  const parts = title.split("|").map((p) => p.trim());
  return parts.map((text, index) => ({
    text,
    accent: index === parts.length - 1 ? accentLast : undefined,
  }));
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  inverse = false,
  accentLast = "navy",
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  inverse?: boolean;
  accentLast?: CiAccent;
  className?: string;
}) {
  const lines = titleToLines(title, accentLast);
  return (
    <header
      className={cn(
        "mb-8 w-full max-w-3xl space-y-4 md:mb-11",
        align === "center" && "mx-auto text-center",
        align === "left" && "text-left",
        className,
      )}
    >
      {eyebrow && (
        <span
          className={cn(
            inverse
              ? "ci-eyebrow-pill border-white/30 bg-white/10 text-white"
              : "ci-eyebrow-pill",
          )}
        >
          {eyebrow}
        </span>
      )}
      {lines ? (
        <CiAccentHeading
          as="h2"
          size="section"
          lines={lines}
          className={inverse ? "[&_span]:text-on-primary" : undefined}
        />
      ) : (
        <h2
          className={cn(
            "ci-section-title text-balance text-pretty",
            inverse ? "text-on-primary" : "text-ink-950",
          )}
        >
          {title}
        </h2>
      )}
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