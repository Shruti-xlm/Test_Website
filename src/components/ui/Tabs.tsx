"use client";

import { cn } from "@/lib/cn";
import { useId, useState } from "react";

export function Tabs<T extends string>({
  tabs,
  initial,
  ariaLabel,
  onChange,
}: {
  tabs: { id: T; label: string; panel: React.ReactNode }[];
  initial?: T;
  ariaLabel: string;
  onChange?: (id: T) => void;
}) {
  const [active, setActive] = useState<T>(initial ?? tabs[0]?.id);
  const baseId = useId();

  if (!tabs.length) return null;

  return (
    <div>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex flex-wrap gap-1 border-b border-ink-200"
      >
        {tabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => {
                setActive(tab.id);
                onChange?.(tab.id);
              }}
              className={cn(
                "-mb-px border-b-2 px-4 py-2.5 text-body font-semibold transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                selected
                  ? "border-accent text-primary font-bold"
                  : "border-transparent text-ink-500 hover:text-ink-700",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== active}
          className="pt-8"
        >
          {tab.panel}
        </div>
      ))}
    </div>
  );
}