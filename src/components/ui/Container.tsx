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
        "mx-auto w-full max-w-[var(--container-max)] px-5 py-[var(--space-page-y)] md:px-10",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}