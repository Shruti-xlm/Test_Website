import { cn } from "@/lib/cn";
import type { HTMLAttributes, ReactNode } from "react";

export function Card({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-md)] border border-ink-200 bg-surface text-ink-950 shadow-sm ds-card-hover",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-ink-100 px-5 py-3">
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="ds-eyebrow text-ink-400">{eyebrow}</p>}
        {title && (
          <h3 className="text-card-title font-bold text-ink-950">{title}</h3>
        )}
      </div>
      {action}
    </div>
  );
}

export function CardBody({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("p-6 lg:p-8", className)}>{children}</div>;
}