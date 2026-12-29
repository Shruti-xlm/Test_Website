"use client";

import type { ReactNode } from "react";
import { ROLE_CHAT_OPTIONS } from "@/lib/roles";
import {
  welcomeInputPlaceholder,
  welcomeUserHint,
} from "@/lib/welcome-coach";
import { cn } from "@/lib/cn";
import type { useTavusWizard } from "@/hooks/useTavusWizard";
import { INTEREST_OPTIONS } from "@/hooks/useTavusWizard";
import { Button } from "@/components/ui/Button";
import { WelcomeVoiceMic } from "@/components/welcome/WelcomeVoiceMic";

type Wizard = ReturnType<typeof useTavusWizard>;

export function WelcomeGate({
  wizard,
  onSkip,
}: {
  wizard: Wizard;
  onSkip: () => void;
}) {
  const {
    deployment,
    phase,
    showInputBar,
    inputValue,
    setInputValue,
    researchConsent,
    setResearchConsent,
    role,
    interests,
    error,
    busy,
    statusLine,
    submitInputStep,
    onRoleSelect,
    toggleInterest,
    finishPersonalization,
    applyVoiceUtterance,
  } = wizard;

  const inputPhase = phase === "name" || phase === "email";

  return (
    <div
      className="welcome-gate fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-y-auto bg-ground px-4 py-10"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to xLM"
    >
      <button
        type="button"
        onClick={onSkip}
        className="absolute right-4 top-4 rounded-full border border-ink-200 bg-white px-4 py-2 text-body-sm font-semibold text-ink-700 shadow-sm hover:bg-ink-50"
      >
        Skip to site
      </button>

      <WelcomeAnimate className="welcome-gate-inner flex w-full max-w-3xl flex-col items-center gap-6">
        <p className="font-heading text-center text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">
          xLM{" "}
          <span className="font-semibold text-ink-500">Continuous Intelligence</span>
        </p>

        <div
          className={cn(
            "welcome-video-frame w-full max-w-xl",
            deployment
              ? "pointer-events-none min-h-[12rem] aspect-video"
              : "overflow-hidden rounded-2xl border border-ink-200 bg-surface p-8 shadow-[var(--shadow-marketing)]",
          )}
          style={deployment ? { minHeight: "12rem", aspectRatio: "16 / 9" } : undefined}
          aria-label={deployment ? "Video guide" : undefined}
        >
          {!deployment ? (
            <p className="text-center text-body-sm text-ink-600">
              Video guide is off. Set{" "}
              <code className="rounded bg-ink-100 px-1 text-ink-800">
                NEXT_PUBLIC_TAVUS_DEPLOYMENT_ID
              </code>{" "}
              in <code className="rounded bg-ink-100 px-1 text-ink-800">.env.local</code> and
              restart the dev server.
            </p>
          ) : (
            <p className="sr-only">Tavus guide loads in this area</p>
          )}
        </div>

        {welcomeUserHint(phase) ? (
          <p className="text-center text-body-sm font-medium text-ink-600">
            {welcomeUserHint(phase)}
          </p>
        ) : null}
        {statusLine && phase !== "building" ? (
          <p className="text-center text-caption text-ink-500">{statusLine}</p>
        ) : null}

        {showInputBar && inputPhase ? (
          <form
            className="welcome-google-bar w-full max-w-2xl"
            onSubmit={(e) => {
              e.preventDefault();
              void submitInputStep();
            }}
          >
            <div className="welcome-search-shell flex items-center gap-2 rounded-full border border-ink-200/80 bg-white py-2.5 pl-5 pr-3 shadow-[0_2px_12px_rgb(8_13_24/0.08)] transition-ui focus-within:border-ink-300 focus-within:shadow-[0_2px_16px_rgb(8_13_24/0.1)]">
              <span className="text-ink-400" aria-hidden>
                +
              </span>
              <input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={welcomeInputPlaceholder(phase)}
                disabled={busy}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="welcome-search-input min-w-0 flex-1 border-0 bg-transparent text-body text-ink-950 shadow-none outline-none ring-0 placeholder:text-ink-500 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
                aria-label={welcomeInputPlaceholder(phase)}
                autoFocus
              />
              <WelcomeVoiceMic
                compact
                disabled={busy}
                onUtterance={applyVoiceUtterance}
                onInterim={(text) => setInputValue(text)}
                label={
                  phase === "email"
                    ? "Speak your work email"
                    : "Speak your name"
                }
              />
            </div>
            <p className="mt-2 text-center text-caption text-ink-500">
              Press Enter to continue, or tap the mic and speak clearly.
            </p>
          </form>
        ) : null}

        {(phase === "role" || phase === "interests") && !busy ? (
          <WelcomeVoiceMic
            disabled={busy}
            onUtterance={applyVoiceUtterance}
            label={
              phase === "role"
                ? "Speak your role"
                : "Speak your priorities"
            }
          />
        ) : null}

        {phase === "role" || phase === "interests" ? (
          <label className="flex max-w-lg cursor-pointer items-start gap-2 text-caption text-ink-600">
            <input
              type="checkbox"
              checked={researchConsent}
              onChange={(e) => setResearchConsent(e.target.checked)}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              Research my company from public sources to tailor xLM recommendations (optional)
            </span>
          </label>
        ) : null}

        {phase === "role" ? (
          <ChoiceGrid
            options={ROLE_CHAT_OPTIONS.map((o) => ({
              key: o.value,
              label: o.label,
              selected: role === o.value,
              onClick: () => onRoleSelect(o.value),
            }))}
          />
        ) : null}

        {phase === "interests" ? (
          <>
            <ChoiceGrid
              options={INTEREST_OPTIONS.map((o) => ({
                key: o.value,
                label: o.label,
                selected: interests.includes(o.value),
                onClick: () => toggleInterest(o.value),
              }))}
              multi
            />
            <Button
              type="button"
              className="mt-2 min-w-[12rem]"
              disabled={busy}
              onClick={() => void finishPersonalization()}
            >
              Build my page
            </Button>
          </>
        ) : null}

        {phase === "building" ? (
          <p className="text-body-sm text-ink-600">{statusLine ?? "Personalizing…"}</p>
        ) : null}

        {error ? (
          <p className="text-caption text-warning" role="alert">
            {error}
          </p>
        ) : null}
      </WelcomeAnimate>
    </div>
  );
}

function ChoiceGrid({
  options,
  multi,
}: {
  options: {
    key: string;
    label: string;
    selected: boolean;
    onClick: () => void;
  }[];
  multi?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex w-full max-w-2xl flex-wrap justify-center gap-2",
        !multi && "max-h-48 overflow-y-auto",
      )}
    >
      {options.map((opt) => (
        <button
          key={opt.key}
          type="button"
          onClick={opt.onClick}
          className={cn(
            "rounded-full border px-4 py-2 text-body-sm font-semibold transition-colors",
            opt.selected
              ? "border-blue-200 bg-blue-50 text-blue-800 shadow-sm"
              : "border-ink-200 bg-white text-ink-800 shadow-sm hover:border-ink-300 hover:bg-ink-50",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function WelcomeAnimate({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("welcome-enter", className)}>{children}</div>;
}
