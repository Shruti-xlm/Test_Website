"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { TavusEmbedPanel } from "@/components/tavus/TavusEmbedPanel";
import type { useTavusWizard } from "@/hooks/useTavusWizard";

type Wizard = ReturnType<typeof useTavusWizard>;

export function TavusVideoDock({
  wizard,
  defaultOpen = true,
}: {
  wizard: Wizard;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const {
    deployment,
    tavusContext,
    customGreeting,
    speakTrigger,
    speakMoment,
    speakThisAloud,
    embedInstanceKey,
    tavusMemoryKey,
  } = wizard;

  if (!deployment) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-end px-4 sm:px-6">
      <div className="pointer-events-auto flex flex-col items-end gap-3">
        {open ? (
          <div className="welcome-dock-panel w-[min(calc(100vw-1.5rem),22rem)] overflow-hidden rounded-2xl border border-ink-200/90 bg-surface shadow-[var(--shadow-2)]">
            <header className="flex items-center justify-between border-b border-ink-100 px-3 py-2">
              <p className="text-caption font-bold text-ink-800">Your xLM guide</p>
              <button
                type="button"
                className="text-caption font-semibold text-primary"
                onClick={() => setOpen(false)}
              >
                Minimize
              </button>
            </header>
            <div className="bg-ink-950 p-1.5">
              <TavusEmbedPanel
                key={embedInstanceKey}
                deploymentId={deployment}
                conversationalContext={tavusContext}
                customGreeting={customGreeting}
                memoryStoreKey={tavusMemoryKey}
                contextFlushKey={speakTrigger}
                speakScript={
                  speakMoment === "page_reveal" && speakTrigger > 0
                    ? speakThisAloud
                    : undefined
                }
                className="w-full overflow-hidden rounded-xl"
              />
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={cn(
            "chat-fab flex size-[3.75rem] shrink-0 items-center justify-center border-2",
            open
              ? "border-ink-200 bg-surface text-ink-800"
              : "chat-launcher-pulse border-primary bg-primary text-on-primary",
          )}
        >
          <span className="sr-only">{open ? "Minimize guide" : "Open guide"}</span>
          <VideoIcon className="size-7" />
        </button>
      </div>
    </div>
  );
}

function VideoIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M4 7.5A1.5 1.5 0 015.5 6h9A1.5 1.5 0 0116 7.5v9A1.5 1.5 0 0114.5 18h-9A1.5 1.5 0 014 16.5v-9z"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M16 10l4-2.5v9L16 14v-4z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}