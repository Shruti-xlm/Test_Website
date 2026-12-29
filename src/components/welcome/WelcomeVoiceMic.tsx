"use client";

import { cn } from "@/lib/cn";
import { useBrowserSpeechInput } from "@/hooks/useBrowserSpeechInput";

export function WelcomeVoiceMic({
  disabled,
  onUtterance,
  onInterim,
  className,
  compact = false,
  label = "Speak your answer",
}: {
  disabled?: boolean;
  onUtterance: (text: string) => void | Promise<void>;
  onInterim?: (text: string) => void;
  className?: string;
  compact?: boolean;
  label?: string;
}) {
  const { supported, listening, error, toggle, clearError } = useBrowserSpeechInput({
    onFinalTranscript: (text) => {
      void onUtterance(text);
    },
    onInterimTranscript: onInterim,
  });

  if (!supported) return null;

  return (
    <div
      className={cn(compact ? "relative shrink-0" : "flex flex-col items-center gap-1", className)}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          clearError();
          toggle();
        }}
        aria-pressed={listening}
        aria-label={listening ? "Stop listening" : label}
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full transition-ui",
          listening
            ? "bg-red-50 text-red-700 ring-2 ring-red-200"
            : "text-ink-600 hover:bg-ink-50",
          disabled && "opacity-50",
        )}
      >
        <MicIcon listening={listening} />
      </button>
      {!compact && listening ? (
        <span className="text-caption font-medium text-red-700">Listening…</span>
      ) : null}
      {!compact && !listening ? (
        <span className="text-caption text-ink-500">Tap mic to speak</span>
      ) : null}
      {error && !compact ? (
        <p className="max-w-xs text-center text-caption text-warning" role="alert">
          {error}
        </p>
      ) : null}
      {error && compact ? (
        <p
          className="absolute right-0 top-full z-10 mt-1 max-w-[14rem] rounded-md border border-warning/30 bg-warning-bg px-2 py-1 text-caption text-warning shadow-sm"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

function MicIcon({ listening }: { listening: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 14a3 3 0 003-3V6a3 3 0 10-6 0v5a3 3 0 003 3z"
        stroke="currentColor"
        strokeWidth="1.75"
        className={listening ? "animate-pulse" : undefined}
      />
      <path
        d="M6 11v1a6 6 0 0012 0v-1M12 18v3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}