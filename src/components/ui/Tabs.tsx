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
        className="inline-flex flex-wrap gap-1 rounded-full border border-ink-200 bg-ink-100 p-1"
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
                "rounded-full px-4 py-2 text-sm font-medium transition-ui focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                selected
                  ? "bg-surface text-ink-950 shadow-sm"
                  : "text-ink-500 hover:text-ink-800",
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