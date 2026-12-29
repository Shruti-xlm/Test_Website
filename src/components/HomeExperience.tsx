"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useTavusWizard } from "@/hooks/useTavusWizard";
import { WelcomeGate } from "@/components/welcome/WelcomeGate";
import {
  PersistentTavusGuide,
  type TavusGuidePlacement,
} from "@/components/welcome/PersistentTavusGuide";

const WELCOME_SKIP_KEY = "xlm_welcome_skip";

/** Homepage opens; guide moves to the corner dock so content is visible. */
const SITE_REVEAL_MS = 2_500;

export function HomeExperience({
  children,
  deploymentId,
}: {
  children: ReactNode;
  deploymentId?: string;
}) {
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [siteRevealed, setSiteRevealed] = useState(false);
  const [guideEnabled, setGuideEnabled] = useState(Boolean(deploymentId?.trim()));
  const [guidePlacement, setGuidePlacement] =
    useState<TavusGuidePlacement>("welcome");
  const [dockOpen, setDockOpen] = useState(true);
  const revealTimersStarted = useRef(false);

  const wizard = useTavusWizard(deploymentId);
  const { pageStatus, nudgePageRevealSpeech } = wizard;

  useEffect(() => {
    try {
      if (sessionStorage.getItem(WELCOME_SKIP_KEY) === "1") {
        setWelcomeOpen(false);
        setSiteRevealed(true);
        setGuideEnabled(false);
        setGuidePlacement("hidden");
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (pageStatus !== "ready" || revealTimersStarted.current) return;
    revealTimersStarted.current = true;

    const revealSite = window.setTimeout(() => {
      setSiteRevealed(true);
      setWelcomeOpen(false);
      setGuidePlacement("dock");
      setDockOpen(true);
      nudgePageRevealSpeech();
    }, SITE_REVEAL_MS);

    return () => {
      window.clearTimeout(revealSite);
    };
  }, [pageStatus, nudgePageRevealSpeech]);

  const handleSkip = () => {
    try {
      sessionStorage.setItem(WELCOME_SKIP_KEY, "1");
    } catch {
      /* ignore */
    }
    setWelcomeOpen(false);
    setSiteRevealed(true);
    setGuideEnabled(false);
    setGuidePlacement("hidden");
  };

  const activePlacement: TavusGuidePlacement = !guideEnabled
    ? "hidden"
    : welcomeOpen
      ? "welcome"
      : guidePlacement;

  return (
    <>
      <div
        className={cn(
          "min-h-0 flex-1 transition-opacity duration-700 ease-out",
          siteRevealed
            ? "opacity-100"
            : "pointer-events-none opacity-0",
        )}
        aria-hidden={!siteRevealed}
      >
        {children}
      </div>

      {welcomeOpen ? (
        <WelcomeGate wizard={wizard} onSkip={handleSkip} />
      ) : null}

      {guideEnabled ? (
        <PersistentTavusGuide
          wizard={wizard}
          placement={activePlacement}
          dockOpen={dockOpen}
          onDockOpenChange={setDockOpen}
        />
      ) : null}
    </>
  );
}