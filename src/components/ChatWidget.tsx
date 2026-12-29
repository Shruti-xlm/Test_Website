"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  BuildPageResponse,
  Question,
  RoleSelectionValue,
  VisitorProfile,
} from "@/sanity/types";
import { AI_KEY_MISSING } from "@/lib/ai";
import {
  clearStoredPageState,
  readStoredPageState,
  readStoredProfile,
} from "@/lib/page-storage";
import { usePersonalization } from "@/context/PersonalizationContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import {
  isOptionalEmailValid,
  isQuestionActiveForProfile,
  sanitizeProfileText,
} from "@/lib/visitor-context";
import { nextActiveQuestionIndex, sortChatQuestions } from "@/lib/chat-questions";
import { ChatIntakeForm } from "@/components/ChatIntakeForm";
import { mergeInterestsFromChatMessage } from "@/lib/interests-from-chat";
import { persistVisitorProfile } from "@/lib/profile-storage";
import { buildNonProductResearchTeaser } from "@/lib/engagement-messages";
import { ChatMessageQueue } from "@/lib/chat-queue";
import {
  getOrCreateVisitorToken,
  VISITOR_TOKEN_HEADER,
} from "@/lib/visitor-token";
import type { CompanyResearchResult } from "@/sanity/types";
import { ChatCompanyInsightCard } from "@/components/chat/ChatCompanyInsightCard";
import {
  buildPersonalizationSnapshot,
  featuredProductLabels,
} from "@/lib/sync-personalization";

function researchWithVisitorName(
  research: CompanyResearchResult,
  visitorName: string,
): CompanyResearchResult {
  const name = visitorName.trim() || "there";
  if (!research.insight) return research;
  const md = research.insight.formattedMarkdown;
  if (md.startsWith(`${name},`)) return research;
  return {
    ...research,
    insight: {
      ...research.insight,
      formattedMarkdown: md.replace(/^[^,]+,/, `${name},`),
    },
  };
}

type SetupMessage =
  | { id: string; type: "bot"; text: string; variant?: "default" | "success" | "muted" }
  | { id: string; type: "user"; text: string }
  | {
      id: string;
      type: "insight";
      company: string;
      research: CompanyResearchResult;
      showFollowUp?: boolean;
    };

const SUGGESTED_PROMPTS = [
  "What is cIV?",
  "How does continuous validation work?",
  "Which app fits QC monitoring?",
] as const;

export function ChatWidget({ questions }: { questions: Question[] }) {
  const {
    applyBuildPage,
    syncWizardProfile,
    showGeneralSite,
    setBuildingPage,
    profile: savedProfile,
    defaultContent,
    content,
    isPersonalized,
  } = usePersonalization();

  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<"intake" | "questions" | "chat">("intake");
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<VisitorProfile>({});
  const [setupMessages, setSetupMessages] = useState<SetupMessage[]>([]);
  const [multiSelection, setMultiSelection] = useState<string[]>([]);
  const [textInput, setTextInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [freeChatInput, setFreeChatInput] = useState("");
  const bootstrapped = useRef(false);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const companyResearchRef = useRef<CompanyResearchResult | null>(null);
  const [companyResearch, setCompanyResearch] = useState<CompanyResearchResult | null>(
    null,
  );
  const buildGenerationRef = useRef(0);
  const pageBuildStartedRef = useRef(false);
  const insightDeliveredRef = useRef(false);
  const researchPendingRef = useRef(false);
  const teaserShownRef = useRef(false);
  const roleQuestionAnsweredRef = useRef(false);
  const pendingInsightRef = useRef<{
    company: string;
    research: CompanyResearchResult;
  } | null>(null);
  const queueRef = useRef<ChatMessageQueue | null>(null);
  const [insightHighlight, setInsightHighlight] = useState<{
    company: string;
    research: CompanyResearchResult;
  } | null>(null);
  const [queueTyping, setQueueTyping] = useState(false);
  const [pinCompany, setPinCompany] = useState<string | null>(null);
  /** Footer options only after the queued question bubble has been shown. */
  const [questionInputReady, setQuestionInputReady] = useState(false);

  const allQuestions = useMemo(() => sortChatQuestions(questions), [questions]);
  const allQuestionsRef = useRef(allQuestions);
  allQuestionsRef.current = allQuestions;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const defaultSectionsRef = useRef(defaultContent.sections);
  defaultSectionsRef.current = defaultContent.sections;
  const currentQuestion = allQuestions[step];
  const answerType = currentQuestion?.type ?? "single";

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          profile,
          companyResearch,
          email: profile.email?.trim() || undefined,
        },
        headers: {
          [VISITOR_TOKEN_HEADER]: getOrCreateVisitorToken(),
        },
      }),
    [profile, companyResearch],
  );

  const {
    messages: aiMessages,
    sendMessage,
    status: chatStatus,
    error: chatError,
    setMessages: setAiMessages,
  } = useChat({
    transport,
  });

  const persistProfile = useCallback(
    (next: VisitorProfile) => {
      const safe = { ...next };
      delete safe.email;
      setProfile(safe);
      profileRef.current = safe;
      persistVisitorProfile(safe);
      syncWizardProfile(safe);
    },
    [syncWizardProfile],
  );

  const scrollTranscriptToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (transcriptRef.current) {
        transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
      }
    });
  }, []);

  if (!queueRef.current) {
    queueRef.current = new ChatMessageQueue({
      onTypingStart: () => setQueueTyping(true),
      onTypingEnd: () => setQueueTyping(false),
      onMessage: (item) => {
        setSetupMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}-${prev.length}`,
            type: "bot",
            text: item.text,
            variant: item.variant ?? "default",
          },
        ]);
        scrollTranscriptToBottom();
      },
      onInsight: (item) => {
        insightDeliveredRef.current = true;
        setInsightHighlight({ company: item.company, research: item.research });
        setPinCompany(item.company);
        setSetupMessages((prev) => [
          ...prev,
          {
            id: `insight-${Date.now()}`,
            type: "insight",
            company: item.company,
            research: item.research,
            showFollowUp: true,
          },
        ]);
        scrollTranscriptToBottom();
      },
      onQuestion: (item) => {
        const idx = allQuestionsRef.current.findIndex(
          (q) => String(q.key) === item.questionKey,
        );
        if (idx >= 0) setStep(idx);
        setQuestionInputReady(true);
      },
      onUser: (item) => {
        setSetupMessages((prev) => [
          ...prev,
          { id: `user-${Date.now()}-${prev.length}`, type: "user", text: item.text },
        ]);
        scrollTranscriptToBottom();
      },
    });
  }

  const deliverCompanyResearch = useCallback(
    (companyName: string, research: CompanyResearchResult, visitorName: string) => {
      researchPendingRef.current = false;
      const personalized = researchWithVisitorName(research, visitorName);
      companyResearchRef.current = personalized;
      setCompanyResearch(personalized);
      pendingInsightRef.current = { company: companyName, research: personalized };
    },
    [],
  );

  const startBackgroundResearch = useCallback(
    (prof: VisitorProfile, attempted: boolean) => {
      const companyName = prof.company?.trim();
      if (!attempted || !companyName) return;
      researchPendingRef.current = true;
      teaserShownRef.current = false;
      insightDeliveredRef.current = false;

      queueRef.current?.enqueue({
        kind: "message",
        text: `Checking public news and recent business updates for ${companyName}…`,
        variant: "muted",
      });

      void fetch("/api/company-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: companyName,
          companyDomain: prof.companyDomain,
          role: prof.role,
          interests: prof.interests,
          visitorName: prof.name?.trim(),
        }),
      })
        .then(async (r) => (await r.json()) as CompanyResearchResult)
        .then((research) => deliverCompanyResearch(companyName, research, prof.name ?? ""))
        .catch(() => {
          deliverCompanyResearch(
            companyName,
            {
              companyFound: false,
              summary: "",
              signals: [],
              relevantNeeds: [],
              reason: "search_unavailable",
              insight: {
                observation:
                  "Company news lookup is temporarily unavailable. We'll continue with role-based personalization only — this is not live company research.",
                implication: "",
                opportunityMessage:
                  "Company news lookup is temporarily unavailable. We'll continue with role-based personalization only — this is not live company research.",
                newsHeadline: "",
                newsSummary: "",
                sourceUrl: "",
                sourceTitle: "",
                researchStatus: "unavailable",
                recommendations: [],
                followUp: "Ready to continue with a few questions?",
                formattedMarkdown:
                  "Company news lookup is temporarily unavailable. We'll continue with role-based personalization only.",
              },
              opener: "",
              confidence: "low",
            },
            prof.name ?? "",
          );
        });
    },
    [deliverCompanyResearch],
  );

  const runPageBuild = useCallback(
    async (payload: VisitorProfile) => {
      const generation = ++buildGenerationRef.current;
      const queue = queueRef.current;
      setSubmitting(true);
      setBuildingPage(true);
      syncWizardProfile(payload);

      const snapshot = buildPersonalizationSnapshot(
        payload,
        companyResearchRef.current,
        defaultContent.products,
        defaultContent.productOrder,
      );
      companyResearchRef.current = snapshot.companyResearch;
      setCompanyResearch(snapshot.companyResearch);

      const co = payload.company?.trim();
      if (
        co &&
        snapshot.companyResearch?.insight?.researchStatus === "verified" &&
        !insightDeliveredRef.current
      ) {
        insightDeliveredRef.current = true;
        queue?.enqueue({
          kind: "insight",
          company: co,
          research: snapshot.companyResearch,
        });
      } else if (pendingInsightRef.current && !insightDeliveredRef.current && co) {
        insightDeliveredRef.current = true;
        queue?.enqueue({
          kind: "insight",
          company: co,
          research: snapshot.companyResearch ?? pendingInsightRef.current.research,
        });
      }

      pendingInsightRef.current = null;
      queue?.enqueue({
        kind: "message",
        text: "Building your page…",
        variant: "muted",
      });

      const fallbackFromDefault = (): BuildPageResponse => ({
        sections: defaultContent.sections,
        sectionLayout:
          defaultContent.sectionLayout?.length > 0
            ? defaultContent.sectionLayout
            : [],
        products: defaultContent.products,
        productOrder: defaultContent.productOrder,
        featuredProducts: defaultContent.featuredProducts,
        productBlurbs: defaultContent.productBlurbs ?? {},
        roiDefaultTabId: defaultContent.roiDefaultTabId,
        greeting: defaultContent.greeting ?? {
          headline: "Validate faster. Audit smarter.",
          intro:
            "Agentic AI for validation, monitoring and audits with human review where it matters.",
        },
        sectionSurfaces: defaultContent.sectionSurfaces,
        companyInsight: defaultContent.companyInsight ?? null,
        companyResearch: companyResearchRef.current,
        aiError: true,
        error: "Could not reach the build service. Profile is saved — try Reset and run again.",
      });

      let data: BuildPageResponse & { error?: string };
      try {
        const res = await fetch("/api/build-page", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profile: payload,
            companyResearch: snapshot.companyResearch,
          }),
        });
        data = (await res.json()) as BuildPageResponse & { error?: string };
        if (!res.ok || !data.sections?.length) {
          data = fallbackFromDefault();
        }
      } catch {
        data = fallbackFromDefault();
      }

      if (generation !== buildGenerationRef.current) {
        setSubmitting(false);
        setBuildingPage(false);
        return;
      }

      if (data.companyResearch) {
        companyResearchRef.current = data.companyResearch;
        setCompanyResearch(data.companyResearch);
      }
      applyBuildPage(data, payload);

      const featuredNames = featuredProductLabels(
        data.featuredProducts ?? snapshot.featuredProducts,
        data.products ?? defaultContent.products,
      );
      const name = payload.name?.trim() || "there";
      const companyLabel = payload.company?.trim();
      const p1 = featuredNames[0] ?? "your top priorities";
      const p2 = featuredNames[1];
      setPhase("chat");

      queue?.enqueue({
        kind: "message",
        text: companyLabel
          ? p2
            ? `Your page is ready, ${name}. Featured for ${companyLabel}: ${p1} and ${p2}. Ask me anything.`
            : `Your page is ready, ${name}. Featured for ${companyLabel}: ${p1}. Ask me anything.`
          : p2
            ? `Your page is ready, ${name}. Featured: ${p1} and ${p2}. Ask me anything.`
            : `Your page is ready, ${name}. Ask me anything about the modules on your page.`,
        variant: "success",
      });
      if (data.error) {
        queue?.enqueue({ kind: "message", text: data.error, variant: "muted" });
      }
      const codes = (data.featuredProducts ?? [])
        .map((id) => data.products.find((p) => p._id === id)?.code)
        .filter(Boolean)
        .join(", ");
      queue?.enqueue({
        kind: "message",
        text: codes
          ? `Ask about ${codes}, validation, or audits — answers stay grounded in this demo site.`
          : "Ask about validation, monitoring, or audits — answers stay grounded in this demo site.",
        variant: "muted",
      });

      setSubmitting(false);
      setBuildingPage(false);
    },
    [
      applyBuildPage,
      defaultContent,
      setBuildingPage,
      syncWizardProfile,
    ],
  );

  const buildPage = useCallback(
    (payload: VisitorProfile) => {
      if (pageBuildStartedRef.current) return;
      pageBuildStartedRef.current = true;
      void runPageBuild(payload);
    },
    [runPageBuild],
  );

  const enqueueQuestionAt = useCallback(
    (fromStep: number, prof: VisitorProfile) => {
      const queue = queueRef.current;
      if (!queue) return;
      let idx = nextActiveQuestionIndex(allQuestionsRef.current, fromStep, prof);
      if (idx >= allQuestionsRef.current.length) {
        buildPage(prof);
        setStep(idx);
        return;
      }
      setStep(idx);
      setQuestionInputReady(false);
      const q = allQuestionsRef.current[idx]!;
      queue.enqueue({
        kind: "question",
        questionKey: String(q.key),
        text: q.text ?? "",
      });
    },
    [buildPage],
  );

  useEffect(() => {
    if (bootstrapped.current || !allQuestions.length) return;
    bootstrapped.current = true;

    try {
      const stored = readStoredProfile();
      const storedPage = readStoredPageState();
      if (stored && storedPage) {
        setProfile(stored);
        if (storedPage.companyResearch) {
          companyResearchRef.current = storedPage.companyResearch;
          setCompanyResearch(storedPage.companyResearch);
        }
        setSetupMessages([
          {
            id: "welcome",
            type: "bot",
            text: "Welcome back. Ask anything below.",
            variant: "success",
          },
        ]);
        setPhase("chat");
        setStep(allQuestions.length);
        return;
      }
    } catch {
      clearStoredPageState();
    }

    queueRef.current?.enqueue({
      kind: "message",
      text: "Hi — I'm the xLM Guide.",
    });
    setPhase("intake");
  }, [allQuestions.length]);

  const applyPatch = (
    key: Question["key"],
    value: string | string[],
  ): Partial<VisitorProfile> => {
    if (key === "role") return { role: value as RoleSelectionValue };
    if (key === "name") return { name: sanitizeProfileText(value as string) };
    if (key === "company") return { company: sanitizeProfileText(value as string) };
    if (key === "email") return { email: sanitizeProfileText(value as string, 120) };
    if (key === "companyAbout") {
      return { companyAbout: sanitizeProfileText(value as string) };
    }
    if (key === "recentFocus") {
      return { recentFocus: sanitizeProfileText(value as string) };
    }
    if (key === "industry") return { industry: value as string };
    if (key === "interests") return { interests: value as string[] };
    if (key === "lookingFor") return { lookingFor: sanitizeProfileText(value as string) };
    if (typeof key === "string" && typeof value === "string") {
      return { [key]: value } as Partial<VisitorProfile>;
    }
    return {};
  };

  const continueWizard = useCallback(
    (next: VisitorProfile, fromStep: number) => {
      setMultiSelection([]);
      setTextInput("");
      enqueueQuestionAt(fromStep + 1, next);
    },
    [enqueueQuestionAt],
  );

  const dismissInsightFollowUp = useCallback((insightId: string) => {
    setSetupMessages((prev) =>
      prev.map((m) =>
        m.type === "insight" && m.id === insightId ? { ...m, showFollowUp: false } : m,
      ),
    );
  }, []);

  const advance = useCallback(
    (display: string, patch: Partial<VisitorProfile>) => {
      const queue = queueRef.current;
      if (!queue) return;
      const wasRole = currentQuestion?.key === "role";
      if (wasRole) roleQuestionAnsweredRef.current = true;
      queue.enqueueUser(display);
      queue.releaseUser();

      const next: VisitorProfile = { ...profile, ...patch };

      if (
        wasRole &&
        researchPendingRef.current &&
        !teaserShownRef.current &&
        !insightDeliveredRef.current
      ) {
        const teaser = buildNonProductResearchTeaser(defaultSectionsRef.current);
        if (teaser) {
          teaserShownRef.current = true;
          queue.enqueue({ kind: "message", text: teaser, variant: "muted" });
        }
      }

      persistProfile(next);
      setProfile(next);
      profileRef.current = next;
      continueWizard(next, step);
    },
    [
      currentQuestion?.key,
      persistProfile,
      profile,
      step,
      continueWizard,
      defaultContent.products,
    ],
  );

  useEffect(() => {
    if (phase !== "questions" || step >= allQuestions.length) return;
    const queue = queueRef.current;
    if (queue?.isWaitingForUser()) return;
    const q = allQuestions[step];
    if (q && !isQuestionActiveForProfile(q.key, profile)) {
      enqueueQuestionAt(step + 1, profile);
    }
  }, [phase, step, allQuestions, profile, enqueueQuestionAt]);

  const reset = () => {
    queueRef.current?.clear();
    clearStoredPageState();
    companyResearchRef.current = null;
    setCompanyResearch(null);
    buildGenerationRef.current += 1;
    pageBuildStartedRef.current = false;
    researchPendingRef.current = false;
    pendingInsightRef.current = null;
    insightDeliveredRef.current = false;
    teaserShownRef.current = false;
    roleQuestionAnsweredRef.current = false;
    showGeneralSite();
    setProfile({});
    setStep(0);
    setPhase("intake");
    setSetupMessages([]);
    setAiMessages([]);
    setFreeChatInput("");
    setPinCompany(null);
    setInsightHighlight(null);
    setQuestionInputReady(false);
    queueRef.current?.enqueue({
      kind: "message",
      text: "Hi — I'm the xLM Guide.",
    });
    setPhase("intake");
  };

  const chatBusy = chatStatus === "submitted" || chatStatus === "streaming";
  const chatErrorText =
    chatError?.message === AI_KEY_MISSING || chatError?.message?.includes(AI_KEY_MISSING)
      ? AI_KEY_MISSING
      : chatError?.message;

  const questionProgress =
    allQuestions.length > 0
      ? Math.min(100, Math.round((step / allQuestions.length) * 100))
      : 0;

  const showQuestionUi =
    phase === "questions" &&
    currentQuestion &&
    step < allQuestions.length &&
    questionInputReady;

  useEffect(() => {
    if (!open || !transcriptRef.current) return;
    transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
  }, [open, setupMessages, aiMessages, queueTyping, chatBusy, phase]);

  const sendPrompt = useCallback(
    (text: string) => {
      const t = text.trim();
      if (!t || chatBusy) return;

      const mergedInterests = mergeInterestsFromChatMessage(t, profile.interests);
      if (mergedInterests && isPersonalized) {
        const nextProfile: VisitorProfile = { ...profile, interests: mergedInterests };
        persistProfile(nextProfile);
        queueRef.current?.enqueue({
          kind: "message",
          text: "Updating the page to reflect your latest interests…",
          variant: "muted",
        });
        void runPageBuild(nextProfile);
      }

      void sendMessage({ text: t });
      setFreeChatInput("");
    },
    [chatBusy, isPersonalized, persistProfile, profile, runPageBuild, sendMessage],
  );

  return (
    <div
      className="pointer-events-none fixed z-[60] flex flex-col items-end gap-3"
      style={{
        right: "max(1.25rem, env(safe-area-inset-right, 0px))",
        bottom: "max(1.25rem, env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="pointer-events-auto flex flex-col items-end gap-4">
        {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="xLM Guide"
          className="chat-messenger-panel chat-panel-enter pointer-events-auto flex max-h-[min(36rem,calc(100dvh-6.5rem))] w-[min(calc(100vw-1.5rem),24rem)] flex-col overflow-hidden border border-ink-200/90 bg-surface sm:max-h-[min(40rem,calc(100dvh-5.5rem))] sm:w-[23.75rem]"
        >
          <header
            className="relative shrink-0 overflow-hidden border-b border-ink-200 px-4 pb-3 pt-4 text-on-primary"
            style={{ background: "var(--gradient-brand-band)" }}
          >
            <div className="ds-ambient-grid absolute inset-0 opacity-15" aria-hidden />
            <div className="relative flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <GuideAvatar large />
                <div className="min-w-0">
                  <p className="text-body font-bold tracking-tight">xLM Guide</p>
                  <p className="truncate text-caption text-blue-100/95">
                    {phase === "intake"
                      ? "Tell us about you"
                      : phase === "questions"
                        ? "A few quick questions"
                        : "Validation, monitoring, and audits"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close guide"
                onClick={() => setOpen(false)}
                className="shrink-0 rounded-xs border border-white/25 bg-white/10 px-2.5 py-1 text-caption font-bold backdrop-blur-sm transition hover:bg-white/20"
              >
                Close
              </button>
            </div>

            {pinCompany && insightHighlight ? (
              <button
                type="button"
                className="relative mt-3 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-caption font-semibold text-on-primary"
                onClick={() => {
                  queueRef.current?.enqueue({
                    kind: "insight",
                    company: pinCompany,
                    research: insightHighlight.research,
                  });
                }}
              >
                About {pinCompany}
              </button>
            ) : null}

            {showQuestionUi && (
              <div className="relative mt-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="success" className="border-white/20 bg-white/10 text-on-primary">
                    Question {Math.min(step + 1, allQuestions.length)} of{" "}
                    {allQuestions.length}
                  </Badge>
                  <span className="text-caption tabular-nums text-blue-100/90">
                    {questionProgress}% complete
                  </span>
                </div>
                <div
                  className="h-1.5 overflow-hidden rounded-xs bg-white/15"
                  role="progressbar"
                  aria-valuenow={questionProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-xs bg-accent transition-[width] duration-[var(--dur-base)]"
                    style={{ width: `${Math.max(questionProgress, 8)}%` }}
                  />
                </div>
              </div>
            )}
          </header>

          <div
            ref={transcriptRef}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-ground px-4 py-4"
            aria-live="polite"
          >
            {setupMessages.map((msg) =>
              msg.type === "insight" ? (
                <div key={msg.id} className="chat-bubble-in pl-0 sm:pl-2">
                  <ChatCompanyInsightCard
                    company={msg.company}
                    research={msg.research}
                    onTailor={
                      msg.showFollowUp
                        ? () => dismissInsightFollowUp(msg.id)
                        : undefined
                    }
                    onDecline={
                      msg.showFollowUp
                        ? () => dismissInsightFollowUp(msg.id)
                        : undefined
                    }
                  />
                </div>
              ) : (
                <Bubble
                  key={msg.id}
                  role={msg.type}
                  variant={msg.type === "bot" ? msg.variant : undefined}
                >
                  <MessageText text={msg.text} />
                </Bubble>
              ),
            )}

            {phase === "chat" &&
              aiMessages.map((message) => (
                <Bubble key={message.id} role={message.role === "user" ? "user" : "bot"}>
                  <MessageText
                    text={message.parts
                      .filter((p) => p.type === "text")
                      .map((p) => (p.type === "text" ? p.text : ""))
                      .join("")}
                  />
                </Bubble>
              ))}

            {phase === "chat" && !aiMessages.length && !chatBusy && !submitting && (
              <SuggestedPrompts onSelect={sendPrompt} />
            )}

            {(queueTyping || submitting) && (
              <TypingIndicator label="One moment…" />
            )}

            {chatBusy && phase === "chat" && (
              <TypingIndicator label="Composing answer…" />
            )}

            {chatErrorText && phase === "chat" && (
              <p className="rounded-xs border border-warning bg-warning-bg px-3 py-2 text-body-sm text-warning">
                {chatErrorText}
              </p>
            )}
          </div>

          <footer className="shrink-0 space-y-2 border-t border-ink-200 bg-surface px-4 py-3">
            {phase === "intake" && (
              <ChatIntakeForm
                disabled={submitting}
                onIntakeSubmit={({ profile: intakeProfile, researchAttempted }) => {
                  insightDeliveredRef.current = false;
                  pendingInsightRef.current = null;
                  roleQuestionAnsweredRef.current = false;
                  persistProfile(intakeProfile);
                  setProfile(intakeProfile);
                  profileRef.current = intakeProfile;
                  const company = intakeProfile.company?.trim();
                  const displayName = intakeProfile.name?.trim() || "there";
                  const queue = queueRef.current;
                  if (queue) {
                    if (company && researchAttempted) {
                      queue.enqueue({
                        kind: "message",
                        text: `Thanks${displayName !== "there" ? `, ${displayName}` : ""}! I'll check public news for ${company} in the background while we continue.`,
                        variant: "muted",
                      });
                    } else if (displayName !== "there" || company) {
                      const who =
                        displayName !== "there" && company
                          ? `${displayName} at ${company}`
                          : displayName !== "there"
                            ? displayName
                            : company;
                      queue.enqueue({
                        kind: "message",
                        text: `Thanks, ${who}. A few quick questions next.`,
                      });
                    }
                  }
                  startBackgroundResearch(intakeProfile, researchAttempted);
                  const line = [intakeProfile.name, intakeProfile.company]
                    .filter(Boolean)
                    .join(" at ");
                  queue?.enqueueUser(line || "Continue");
                  setPhase("questions");
                  enqueueQuestionAt(0, intakeProfile);
                }}
              />
            )}
            {showQuestionUi && (
              <QuestionControls
                answerType={answerType}
                question={currentQuestion}
                submitting={submitting}
                multiSelection={multiSelection}
                setMultiSelection={setMultiSelection}
                textInput={textInput}
                setTextInput={setTextInput}
                onSingle={(option) => {
                  if (!currentQuestion.key) return;
                  advance(option.label, applyPatch(currentQuestion.key, option.value));
                }}
                onMulti={() => {
                  const key = currentQuestion.key ?? "interests";
                  advance(
                    multiSelection.join(", "),
                    applyPatch(key, multiSelection),
                  );
                }}
                onText={(value, skip) => {
                  if (!currentQuestion.key) return;
                  if (skip) {
                    advance("Skipped", {});
                    return;
                  }
                  if (
                    currentQuestion.key === "email" &&
                    !isOptionalEmailValid(value)
                  ) {
                    queueRef.current?.enqueue({
                      kind: "message",
                      text: "That email does not look valid — try again or skip.",
                      variant: "muted",
                    });
                    return;
                  }
                  const display =
                    currentQuestion.key === "email" ? "Email provided" : value;
                  advance(display, applyPatch(currentQuestion.key, value));
                }}
              />
            )}

            {phase === "chat" && (
              <form
                className="flex items-center gap-2 rounded-xs border border-ink-200 bg-ink-50 p-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendPrompt(freeChatInput);
                }}
              >
                <Input
                  value={freeChatInput}
                  onChange={(e) => setFreeChatInput(e.target.value)}
                  disabled={Boolean(chatErrorText === AI_KEY_MISSING)}
                  placeholder="Ask about cIV, cEMS, audits…"
                  aria-label="Message xLM Guide"
                  className="min-w-0 flex-1 border-ink-200 bg-surface"
                />
                <Button type="submit" size="sm" disabled={!freeChatInput.trim() || chatBusy}>
                  Send
                </Button>
              </form>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-ink-100 pt-2">
              <p className="text-micro text-ink-500">
                AI assistant. Responses may contain errors. Not for regulated decisions.
              </p>
              <button
                type="button"
                onClick={reset}
                className="shrink-0 text-micro font-bold text-primary underline-offset-2 hover:underline"
              >
                Reset
              </button>
            </div>
          </footer>
        </div>
        ) : null}

        <div className="flex items-center gap-3">
          {!open && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="chat-teaser hidden max-w-[12.5rem] items-center gap-2 border border-ink-200 bg-surface px-3.5 py-2 text-left transition hover:border-primary sm:inline-flex"
            >
              <span className="text-body-sm font-semibold leading-tight text-ink-800">
                Chat with xLM Guide
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close xLM Guide" : "Open xLM Guide"}
            className={cn(
              "chat-fab relative flex size-[3.75rem] shrink-0 items-center justify-center border-2",
              open
                ? "border-ink-200 bg-surface text-ink-800 hover:bg-ink-50"
                : "chat-launcher-pulse border-primary bg-primary text-on-primary hover:bg-primary-hover",
            )}
          >
            {!open && (
              <span
                className="absolute right-1 top-1 size-3 rounded-full border-2 border-primary bg-accent"
                aria-hidden
              />
            )}
            {open ? (
              <CloseIcon className="size-6" />
            ) : (
              <ChatBubbleIcon className="size-7" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function ChatBubbleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M7 9h10M7 13h6M5 4h14a2 2 0 012 2v9a2 2 0 01-2 2h-3.2l-3.3 2.75a1 1 0 01-1.6-.8V17H5a2 2 0 01-2-2V6a2 2 0 012-2z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GuideAvatar({ large }: { large?: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xs border font-bold",
        large
          ? "size-11 border-white/25 bg-white/10 text-micro text-on-primary backdrop-blur-sm"
          : "size-8 border-primary/30 bg-blue-50 text-micro text-primary",
      )}
      aria-hidden
    >
      xLM
    </span>
  );
}

function MessageText({ text }: { text: string }) {
  const parts = text.split(/\n+/).filter(Boolean);
  if (parts.length <= 1) return <>{text}</>;
  return (
    <>
      {parts.map((line, i) => (
        <p key={i} className={i > 0 ? "mt-2" : undefined}>
          {line}
        </p>
      ))}
    </>
  );
}

function Bubble({
  role,
  children,
  variant = "default",
}: {
  role: "user" | "bot";
  children: ReactNode;
  variant?: "default" | "success" | "muted";
}) {
  const isUser = role === "user";
  return (
    <div
      className={cn("chat-bubble-in flex items-end gap-2.5", isUser && "flex-row-reverse")}
    >
      {!isUser && <GuideAvatar />}
      {isUser && (
        <span
          className="mb-0.5 flex size-8 shrink-0 items-center justify-center rounded-xs bg-primary text-micro font-bold text-on-primary"
          aria-hidden
        >
          You
        </span>
      )}
      <div
        className={cn(
          "max-w-[88%] rounded-lg px-3.5 py-2.5 text-body leading-relaxed",
          isUser && "bg-primary text-on-primary",
          !isUser &&
            variant === "success" &&
            "border border-green-600/30 bg-green-50 text-ink-900",
          !isUser &&
            variant === "muted" &&
            "border border-dashed border-ink-200 bg-ink-50 text-ink-600",
          !isUser &&
            variant === "default" &&
            "border border-ink-200 bg-surface text-ink-800 shadow-[var(--shadow-1)]",
        )}
      >
        {children}
      </div>
    </div>
  );
}

function SuggestedPrompts({ onSelect }: { onSelect: (text: string) => void }) {
  return (
    <div className="space-y-2 pt-1">
      <p className="text-micro font-bold uppercase tracking-wider text-ink-500">
        Try asking
      </p>
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSelect(prompt)}
            className="chat-option rounded-full border border-ink-200 bg-surface px-3 py-1.5 text-body-sm font-medium text-ink-700 hover:border-primary hover:bg-blue-50 hover:text-primary"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}

function TypingIndicator({ label }: { label: string }) {
  return (
    <div className="chat-bubble-in flex items-center gap-2 pl-10 text-caption text-ink-500" role="status">
      <span className="inline-flex gap-1 rounded-full border border-ink-200 bg-surface px-2.5 py-1.5">
        <span className="size-1.5 animate-bounce rounded-full bg-accent [animation-delay:0ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-accent [animation-delay:120ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-accent [animation-delay:240ms]" />
      </span>
      {label}
    </div>
  );
}

function QuestionControls({
  answerType,
  question,
  submitting,
  multiSelection,
  setMultiSelection,
  textInput,
  setTextInput,
  onSingle,
  onMulti,
  onText,
}: {
  answerType: string;
  question: Question;
  submitting: boolean;
  multiSelection: string[];
  setMultiSelection: React.Dispatch<React.SetStateAction<string[]>>;
  textInput: string;
  setTextInput: (v: string) => void;
  onSingle: (option: { label: string; value: string }) => void;
  onMulti: () => void;
  onText: (value: string, skip: boolean) => void;
}) {
  if (answerType === "single") {
    const options = question.options ?? [];
    if (!options.length) {
      return (
        <p className="text-caption text-warning" role="alert">
          This question has no options in the CMS — use Reset or contact support.
        </p>
      );
    }
    return (
      <div className="max-h-[11rem] space-y-2 overflow-y-auto pr-0.5">
        <div className="flex flex-col gap-2">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={submitting}
              onClick={() => onSingle(option)}
              className="chat-option w-full rounded-xs border border-ink-200 bg-surface px-3 py-2.5 text-left text-body-sm font-medium leading-snug text-ink-800 shadow-[var(--shadow-1)] hover:border-primary hover:bg-blue-50 hover:text-primary disabled:opacity-50"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (answerType === "multi") {
    return (
      <div className="max-h-[12rem] space-y-2 overflow-y-auto">
        <p className="text-caption font-semibold text-ink-600">Select all that apply</p>
        {(question.options ?? []).map((option) => {
          const checked = multiSelection.includes(option.value);
          return (
            <label
              key={option.value}
              className={cn(
                "chat-option flex cursor-pointer items-start gap-2.5 rounded-xs border px-3 py-2.5 text-body-sm leading-snug transition",
                checked
                  ? "border-primary bg-blue-50 text-primary"
                  : "border-ink-200 bg-ink-50 text-ink-800 hover:border-primary/40",
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() =>
                  setMultiSelection((prev) =>
                    prev.includes(option.value)
                      ? prev.filter((v) => v !== option.value)
                      : [...prev, option.value],
                  )
                }
                className="mt-0.5 size-4 shrink-0 rounded-xs border-ink-300 accent-primary"
              />
              <span>{option.label}</span>
            </label>
          );
        })}
        <Button
          type="button"
          disabled={!multiSelection.length || submitting}
          onClick={onMulti}
          className="w-full"
        >
          Continue
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-caption font-semibold text-ink-600">Your answer</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const value = textInput.trim();
          if (question.required !== false && !value) return;
          onText(value, false);
        }}
        className="flex gap-2"
      >
        <Input
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          className="min-w-0 flex-1"
          type={question.key === "email" ? "email" : "text"}
          placeholder={
            question.key === "email"
              ? "you@company.com"
              : question.key === "companyAbout"
                ? "e.g. sterile fill-finish for biologics"
                : question.key === "recentFocus"
                  ? "e.g. validating a new MES release"
                  : "Type here…"
          }
          aria-label={question.text ?? "Text answer"}
        />
        <Button type="submit" size="sm" disabled={submitting || (question.required !== false && !textInput.trim())}>
          Send
        </Button>
      </form>
      {question.required === false && (
        <button
          type="button"
          disabled={submitting}
          onClick={() => onText("", true)}
          className="text-caption font-bold text-ink-500 hover:text-primary"
        >
          Skip this question
        </button>
      )}
    </div>
  );
}