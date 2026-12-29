import { cn } from "@/lib/cn";
import type { HTMLAttributes, ReactNode } from "react";

export function Container({
  className,
  children,
  as: Tag = "div",
  ...props
}: HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  as?: "div" | "section" | "header" | "footer";
}) {
  return (
    <Tag
      className={cn(
        "mx-auto w-full max-w-[var(--container-max)] px-4 py-[var(--space-page-y)] sm:px-6 lg:px-8",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}