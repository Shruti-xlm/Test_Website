"use client";

import { useCallback } from "react";
import { cn } from "@/lib/cn";
import { TavusEmbedPanel } from "@/components/tavus/TavusEmbedPanel";
import type { useTavusWizard } from "@/hooks/useTavusWizard";

export type TavusGuidePlacement = "welcome" | "floating" | "dock" | "hidden";

type Wizard = ReturnType<typeof useTavusWizard>;

/**
 * One Tavus session for the whole visit — wrapper moves; embed never unmounts on page reveal.
 */
export function PersistentTavusGuide({
  wizard,
  placement,
  dockOpen,
  onDockOpenChange,
}: {
  wizard: Wizard;
  placement: TavusGuidePlacement;
  dockOpen: boolean;
  onDockOpenChange: (open: boolean) => void;
}) {
  const {
    deployment,
    tavusContext,
    customGreeting,
    speakTrigger: pageRevealSpeakKey,
    speakMoment,
    speakThisAloud,
    stepCueKey,
    stepCueScript,
    embedInstanceKey,
    tavusMemoryKey,
    applyVoiceUtterance,
    phase,
    busy,
  } = wizard;

  const onTavusUserSpeech = useCallback(
    (text: string) => {
      if (busy) return;
      if (
        phase !== "name" &&
        phase !== "email" &&
        phase !== "role" &&
        phase !== "interests"
      ) {
        return;
      }
      void applyVoiceUtterance(text);
    },
    [applyVoiceUtterance, phase, busy],
  );

  const captureWelcomeSpeech =
    phase === "name" ||
    phase === "email" ||
    phase === "role" ||
    phase === "interests";

  if (!deployment || placement === "hidden") return null;

  const dockMinimized = placement === "dock" && !dockOpen;
  const showChrome = !dockMinimized;

  return (
    <>
      <div
        className={cn(
          "pointer-events-none fixed transition-[top,right,bottom,left,width,max-width,opacity,z-index] duration-700 ease-out",
          (placement === "welcome" || placement === "floating") && "z-[80]",
          placement === "dock" && "z-[65]",
          placement === "welcome" &&
            "inset-x-4 top-[max(5.5rem,14vh)] mx-auto w-full max-w-xl opacity-100",
          placement === "floating" &&
            "inset-x-4 top-[max(4rem,10vh)] mx-auto w-full max-w-xl opacity-100",
          placement === "dock" &&
            dockOpen &&
            "bottom-24 right-4 left-auto top-auto w-[min(calc(100vw-1.5rem),22rem)] max-w-none opacity-100",
          dockMinimized &&
            "bottom-0 right-0 h-px w-px overflow-hidden opacity-0",
        )}
      >
        <div
          className={cn(
            "pointer-events-auto overflow-hidden border shadow-[0_8px_40px_rgb(8_13_24/0.12)]",
            placement === "dock"
              ? "rounded-2xl border-ink-200/90 bg-surface shadow-[var(--shadow-2)]"
              : "rounded-2xl border border-ink-200/80 bg-surface shadow-[var(--shadow-marketing)]",
            !showChrome && "border-0 shadow-none",
          )}
        >
          {placement === "floating" && showChrome ? (
            <p className="border-b border-ink-100 bg-ink-50/80 px-3 py-1.5 text-center text-caption font-medium text-ink-600">
              Your guide — scroll the page below while we talk
            </p>
          ) : null}
          <div
            className={cn(
              "min-h-[12rem] w-full bg-surface",
              placement === "dock" && dockOpen && "bg-surface p-1.5",
            )}
          >
            <TavusEmbedPanel
              key={embedInstanceKey}
              deploymentId={deployment}
              conversationalContext={tavusContext}
              customGreeting={customGreeting}
              memoryStoreKey={tavusMemoryKey}
              speakRevealKey={
                speakMoment === "page_reveal" ? pageRevealSpeakKey : 0
              }
              speakScript={
                speakMoment === "page_reveal" && pageRevealSpeakKey > 0
                  ? speakThisAloud
                  : undefined
              }
              stepCueKey={stepCueKey}
              stepCueScript={stepCueScript}
              onUserSpeech={captureWelcomeSpeech ? onTavusUserSpeech : undefined}
              className="w-full overflow-hidden rounded-xl"
            />
          </div>
          {placement === "dock" && dockOpen ? (
            <header className="flex items-center justify-between border-t border-ink-100 bg-surface px-3 py-2">
              <p className="text-caption font-bold text-ink-800">
                Ask about products on your page
              </p>
              <button
                type="button"
                className="text-caption font-semibold text-primary"
                onClick={() => onDockOpenChange(false)}
              >
                Minimize
              </button>
            </header>
          ) : null}
        </div>
      </div>

      {placement === "dock" ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-end px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onDockOpenChange(!dockOpen)}
            aria-expanded={dockOpen}
            className={cn(
              "pointer-events-auto chat-fab flex size-[3.75rem] shrink-0 items-center justify-center border-2",
              dockOpen
                ? "border-ink-200 bg-surface text-ink-800"
                : "chat-launcher-pulse border-primary bg-primary text-on-primary",
            )}
          >
            <span className="sr-only">{dockOpen ? "Minimize guide" : "Open guide"}</span>
            <VideoIcon className="size-7" />
          </button>
        </div>
      ) : null}
    </>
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