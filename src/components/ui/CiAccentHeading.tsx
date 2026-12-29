import { cn } from "@/lib/cn";
import type { ElementType, ReactNode } from "react";

export type CiAccent = "navy" | "green" | "slate" | "amber" | "violet";

const accentClass: Record<CiAccent, string> = {
  navy: "text-primary",
  green: "text-green-600",
  slate: "text-ink-500",
  amber: "text-[#dd7400]",
  violet: "text-violet-600",
};

export function CiAccentHeading({
  as: Tag = "h2",
  size = "section",
  lines,
  className,
  children,
}: {
  as?: ElementType;
  size?: "hero" | "section" | "card";
  lines: { text: string; accent?: CiAccent }[];
  className?: string;
  children?: ReactNode;
}) {
  const sizeClass =
    size === "hero"
      ? "ds-page-title"
      : size === "card"
        ? "font-heading text-2xl font-bold tracking-tight"
        : "ci-section-title";

  return (
    <Tag className={cn(sizeClass, "text-balance text-pretty text-center", className)}>
      {lines.map((line, index) => (
        <span
          key={`${index}-${line.text.slice(0, 24)}`}
          className={line.accent ? accentClass[line.accent] : "text-ink-950"}
        >
          {line.text}
          {index < lines.length - 1 ? <br /> : null}
        </span>
      ))}
      {children}
    </Tag>
  );
}