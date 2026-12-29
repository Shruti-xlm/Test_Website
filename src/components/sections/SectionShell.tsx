import { cn } from "@/lib/cn";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

export function SectionShell({
  id,
  hero,
  children,
  className,
  ...props
}: ComponentPropsWithoutRef<"section"> & {
  hero?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "ds-section-pad w-full bg-ground",
        hero && "ds-page-atmosphere relative isolate overflow-hidden",
        className,
      )}
      {...props}
    >
      <div className="ds-section-flow mx-auto w-full">{children}</div>
    </section>
  );
}