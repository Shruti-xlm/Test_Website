"use client";

import "@tavus/embed";
import type { TavusElement, TavusInteraction } from "@tavus/embed";
import { extractTavusVisitorSpeech } from "@/lib/tavus-user-utterance";
import { useEffect, useRef } from "react";

const CONTEXT_DEBOUNCE_MS = 400;
/** Wait before speaking after a wizard step change (company lookup, role, etc.). */
const STEP_CUE_DELAY_MS = 1_800;
const CONTEXT_APPEND_DEBOUNCE_MS = 1_200;
const ECHO_RETRY_MS = 450;
const ECHO_RETRY_MAX = 80;

type EchoKind = "step" | "reveal";

type PendingEcho = { text: string; kind: EchoKind };

type Props = {
  deploymentId: string;
  conversationalContext?: string;
  customGreeting?: string;
  memoryStoreKey?: string;
  /** Rare: force immediate conversational-context apply (not used on page reveal). */
  contextFlushKey?: number;
  /** When this increments, queue page-reveal speech (echo only — no context flush). */
  speakRevealKey?: number;
  /** Page-reveal script (company research). */
  speakScript?: string;
  /** Welcome step cue — spoken when stepCueKey fires. */
  stepCueKey?: number;
  stepCueScript?: string;
  /** When set, visitor speech from the Tavus call mic is forwarded here (final utterances only). */
  onUserSpeech?: (text: string) => void;
  className?: string;
};

const USER_SPEECH_DEDUPE_MS = 2_500;

function getEmbed(host: HTMLDivElement | null): TavusElement | null {
  return host?.querySelector("tavus-embed") ?? null;
}

function buildEchoInteractions(script: string, kind: EchoKind): TavusInteraction[] {
  const text = script.trim();
  /** Page reveal: echo only (append + echo caused the guide to speak twice). */
  if (kind === "reveal") {
    return [
      {
        event_type: "conversation.echo",
        properties: { text },
      },
    ];
  }
  const append: TavusInteraction = {
    event_type: "conversation.append_llm_context",
    properties: {
      context: `Onboarding step update. Speak to the visitor: ${text}`,
    },
  };
  const echo: TavusInteraction = {
    event_type: "conversation.echo",
    properties: { text },
  };
  return [append, echo];
}

function shortProfileAppend(conversationalContext: string): string | null {
  try {
    const j = JSON.parse(conversationalContext) as {
      visitor?: {
        name?: string;
        company?: string;
        role?: string;
        interests?: string[];
      };
      welcomeFlow?: { step?: string };
      coachPrompt?: string;
      featuredProducts?: string[];
    };
    const parts: string[] = [];
    const v = j.visitor;
    if (v?.name?.trim()) parts.push(`Visitor name: ${v.name.trim()}`);
    if (v?.company?.trim()) parts.push(`Company: ${v.company.trim()}`);
    if (v?.role?.trim()) parts.push(`Role: ${v.role.trim()}`);
    if (v?.interests?.length) parts.push(`Interests: ${v.interests.join(", ")}`);
    if (j.welcomeFlow?.step) parts.push(`UI step: ${j.welcomeFlow.step}`);
    if (j.featuredProducts?.length) {
      parts.push(`Featured products: ${j.featuredProducts.join(", ")}`);
    }
    if (j.coachPrompt?.trim()) {
      parts.push(j.coachPrompt.trim().slice(0, 320));
    }
    return parts.length ? parts.join(" · ") : null;
  } catch {
    return null;
  }
}

function sendPalEcho(el: TavusElement, script: string, kind: EchoKind): boolean {
  const text = script.trim();
  if (!text || typeof el.sendMessage !== "function") return false;

  try {
    for (const interaction of buildEchoInteractions(text, kind)) {
      el.sendMessage(interaction);
    }
    return true;
  } catch {
    return false;
  }
}

export function TavusEmbedPanel({
  deploymentId,
  conversationalContext,
  customGreeting,
  memoryStoreKey,
  contextFlushKey = 0,
  speakRevealKey = 0,
  speakScript,
  stepCueKey = 0,
  stepCueScript,
  onUserSpeech,
  className,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const lastFlushKeyRef = useRef(contextFlushKey);
  const memoryAppliedRef = useRef<string | null>(null);
  const pendingEchoRef = useRef<PendingEcho | null>(null);
  const lastEchoKeyRef = useRef(0);
  const lastStepCueKeyRef = useRef(0);
  const qaModeAnnouncedRef = useRef(false);
  const sessionLiveRef = useRef(false);
  const retryTimerRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);
  const lastContextAppendRef = useRef<string | null>(null);
  const stepCueTimerRef = useRef<number | null>(null);
  const onUserSpeechRef = useRef(onUserSpeech);
  onUserSpeechRef.current = onUserSpeech;
  const lastUserSpeechRef = useRef<{ text: string; at: number } | null>(null);

  const clearRetryTimer = () => {
    if (retryTimerRef.current != null) {
      window.clearInterval(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    retryCountRef.current = 0;
  };

  const tryDeliverPending = () => {
    const pending = pendingEchoRef.current;
    const host = hostRef.current;
    if (!pending || !host || !sessionLiveRef.current) return false;

    const el = getEmbed(host);
    if (!el) return false;

    if (sendPalEcho(el, pending.text, pending.kind)) {
      pendingEchoRef.current = null;
      clearRetryTimer();
      return true;
    }
    return false;
  };

  const queueEcho = (text: string, kind: EchoKind) => {
    pendingEchoRef.current = { text, kind };
    tryDeliverPending();

    if (pendingEchoRef.current && retryTimerRef.current == null) {
      retryTimerRef.current = window.setInterval(() => {
        retryCountRef.current += 1;
        if (retryCountRef.current > ECHO_RETRY_MAX) {
          clearRetryTimer();
          return;
        }
        tryDeliverPending();
      }, ECHO_RETRY_MS);
    }
  };

  useEffect(() => {
    return () => {
      clearRetryTimer();
      if (stepCueTimerRef.current != null) {
        window.clearTimeout(stepCueTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const el = getEmbed(hostRef.current);
    if (!el) return;

    const flush =
      contextFlushKey > 0 && contextFlushKey !== lastFlushKeyRef.current;
    lastFlushKeyRef.current = contextFlushKey;

    const apply = () => {
      if (sessionLiveRef.current) return;
      if (conversationalContext != null) {
        el.setAttribute("conversational-context", conversationalContext);
      }
      if (customGreeting != null) {
        el.setAttribute("custom-greeting", customGreeting);
      }
    };

    if (flush && !sessionLiveRef.current) {
      apply();
      return;
    }

    if (sessionLiveRef.current) return;

    const timer = window.setTimeout(apply, CONTEXT_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [conversationalContext, customGreeting, contextFlushKey]);

  useEffect(() => {
    if (!sessionLiveRef.current || !conversationalContext?.trim()) return;

    try {
      const moment = JSON.parse(conversationalContext).speakMoment as string | undefined;
      if (moment === "page_reveal") return;
    } catch {
      /* ignore */
    }

    const snippet = shortProfileAppend(conversationalContext);
    if (!snippet || snippet === lastContextAppendRef.current) return;

    const timer = window.setTimeout(() => {
      const el = getEmbed(hostRef.current);
      if (!el || !sessionLiveRef.current) return;
      if (typeof el.sendMessage !== "function") return;
      try {
        el.sendMessage({
          event_type: "conversation.append_llm_context",
          properties: {
            context:
              "Visitor profile updated on the website (continue speaking smoothly): " +
              snippet,
          },
        });
        lastContextAppendRef.current = snippet;
      } catch {
        /* session not ready */
      }
    }, CONTEXT_APPEND_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [conversationalContext]);

  useEffect(() => {
    const el = getEmbed(hostRef.current);
    if (!el || !memoryStoreKey) return;
    if (
      sessionLiveRef.current &&
      memoryAppliedRef.current != null &&
      memoryAppliedRef.current !== memoryStoreKey
    ) {
      return;
    }
    if (memoryAppliedRef.current === memoryStoreKey) return;
    memoryAppliedRef.current = memoryStoreKey;
    el.setAttribute("memory-stores", memoryStoreKey);
  }, [memoryStoreKey]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const onConversationLive = () => {
      sessionLiveRef.current = true;
      tryDeliverPending();
    };

    const onConversationEnded = () => {
      sessionLiveRef.current = false;
    };

    host.addEventListener("tavus:conversation-started", onConversationLive);
    host.addEventListener("tavus:conversation-ended", onConversationEnded);
    return () => {
      host.removeEventListener("tavus:conversation-started", onConversationLive);
      host.removeEventListener("tavus:conversation-ended", onConversationEnded);
    };
  }, [deploymentId]);

  useEffect(() => {
    if (!onUserSpeech) return;
    const host = hostRef.current;
    if (!host) return;

    const onProtocolMessage = (ev: Event) => {
      const text = extractTavusVisitorSpeech((ev as CustomEvent).detail);
      const handler = onUserSpeechRef.current;
      if (!text || !handler) return;

      const prev = lastUserSpeechRef.current;
      const now = Date.now();
      if (
        prev &&
        prev.text === text &&
        now - prev.at < USER_SPEECH_DEDUPE_MS
      ) {
        return;
      }
      lastUserSpeechRef.current = { text, at: now };
      handler(text);
    };

    host.addEventListener("tavus:protocol-message", onProtocolMessage);
    return () =>
      host.removeEventListener("tavus:protocol-message", onProtocolMessage);
  }, [onUserSpeech, deploymentId]);

  useEffect(() => {
    if (!speakScript?.trim() || speakRevealKey <= 0) return;
    if (speakRevealKey === lastEchoKeyRef.current) return;
    lastEchoKeyRef.current = speakRevealKey;
    queueEcho(speakScript, "reveal");

    if (qaModeAnnouncedRef.current) return;
    qaModeAnnouncedRef.current = true;
    window.setTimeout(() => {
      const el = getEmbed(hostRef.current);
      if (!el || !sessionLiveRef.current) return;
      if (typeof el.sendMessage !== "function") return;
      try {
        el.sendMessage({
          event_type: "conversation.append_llm_context",
          properties: {
            context:
              "Homepage is open and welcome is complete (qaMode). The visitor may ask product questions in this call; answer from authorizedSiteContent in conversational_context. Do not repeat the page-reveal intro.",
          },
        });
      } catch {
        /* session not ready */
      }
    }, 2_500);
  }, [speakScript, speakRevealKey]);

  useEffect(() => {
    if (!stepCueScript?.trim() || stepCueKey <= 0) return;
    if (stepCueKey === lastStepCueKeyRef.current) return;
    lastStepCueKeyRef.current = stepCueKey;

    if (stepCueTimerRef.current != null) {
      window.clearTimeout(stepCueTimerRef.current);
    }
    stepCueTimerRef.current = window.setTimeout(() => {
      stepCueTimerRef.current = null;
      queueEcho(stepCueScript, "step");
    }, STEP_CUE_DELAY_MS);
  }, [stepCueScript, stepCueKey]);

  return (
    <div
      ref={hostRef}
      className={className}
      style={{ minHeight: "12rem", aspectRatio: "16 / 9" }}
    >
      <tavus-embed deployment-id={deploymentId} layout="inline" />
    </div>
  );
}