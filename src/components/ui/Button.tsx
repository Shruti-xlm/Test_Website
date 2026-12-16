import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

const variantClass: Record<Variant, string> = {
  primary:
    "border border-transparent bg-primary text-on-primary hover:bg-primary-hover",
  secondary:
    "border border-ink-300 bg-surface text-primary hover:bg-blue-50",
  ghost: "border border-transparent bg-transparent text-ink-700 hover:bg-ink-50",
};

const sizeClass: Record<Size, string> = {
  sm: "px-3 py-1.5 text-body-sm",
  md: "px-3.5 py-2 text-body-sm",
  lg: "px-4 py-[9px] text-body",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center rounded-xs font-bold transition-[background-color,border-color,color] duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:border-ink-200 disabled:text-ink-400",
        variantClass[variant],
        sizeClass[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  className,
  variant = "primary",
  size = "md",
  children,
}: {
  href: string;
  className?: string;
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={cn(
        "inline-flex items-center justify-center rounded-xs font-bold transition-[background-color,border-color,color] duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
        variantClass[variant],
        sizeClass[size],
        className,
      )}
    >
      {children}
    </a>
  );
}