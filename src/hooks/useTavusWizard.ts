"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CompanyResearchResult, RoleSelectionValue, VisitorProfile } from "@/sanity/types";
import { usePersonalization } from "@/context/PersonalizationContext";
import {
  corporateDomainFromWorkEmail,
  deriveCompanyDomainFromEmail,
  inferCompanyLabelFromDomain,
  validateWorkEmail,
} from "@/lib/company-domain";
import { sanitizeProfileText } from "@/lib/visitor-context";
import { persistVisitorProfile } from "@/lib/profile-storage";
import { clearStoredPageState, readStoredProfile } from "@/lib/page-storage";
import { submitLeadProgress } from "@/lib/submit-lead";
import {
  readWizardSession,
  writeWizardSession,
} from "@/lib/visitor-wizard-storage";
import {
  buildSiteKnowledgeForGuide,
  buildSpokenPageRevealBrief,
  buildSpokenVisitorBrief,
  buildTavusContextJson,
  fetchBuildPage,
  fetchCompanyResearch,
} from "@/lib/guide-personalize";
import { featuredProductLabels } from "@/lib/sync-personalization";
import {
  buildVisitorStepScript,
  buildWelcomeCoachPrompt,
  welcomeFlowCompleted,
  type WelcomePhase,
} from "@/lib/welcome-coach";
import { withVisitorToken } from "@/lib/visitor-token";
import {
  cleanSpokenName,
  matchInterestsFromSpeech,
  matchRoleFromSpeech,
  normalizeSpeechToEmail,
  speechImpliesFinish,
} from "@/lib/voice-input";

export const INTEREST_OPTIONS = [
  { label: "Faster validation", value: "validation" },
  { label: "Monitoring", value: "monitoring" },
  { label: "Audit & compliance", value: "compliance" },
  { label: "Cost savings", value: "cost" },
] as const;

const TAVUS_MEMORY_SESSION_KEY = "xlm_tavus_memory_session";

/** Stable Tavus memory id for this browser tab — do not swap to email mid-call (drops WebRTC). */
function getOrCreateTavusMemorySessionId(): string {
  if (typeof window === "undefined") return "anonymous";
  try {
    const existing = sessionStorage.getItem(TAVUS_MEMORY_SESSION_KEY);
    if (existing) return existing;
    const id = `visit-${crypto.randomUUID()}`;
    sessionStorage.setItem(TAVUS_MEMORY_SESSION_KEY, id);
    return id;
  } catch {
    return "anonymous";
  }
}

function rotateTavusMemorySessionId(): string {
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(TAVUS_MEMORY_SESSION_KEY);
    } catch {
      /* ignore */
    }
  }
  return getOrCreateTavusMemorySessionId();
}

export function useTavusWizard(deploymentId?: string) {
  const {
    applyBuildPage,
    syncWizardProfile,
    showGeneralSite,
    setBuildingPage,
    defaultContent,
  } = usePersonalization();

  const [phase, setPhase] = useState<WelcomePhase>("intro");
  const [inputValue, setInputValue] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [researchConsent, setResearchConsent] = useState(true);
  const [role, setRole] = useState<RoleSelectionValue | "">("");
  const [interests, setInterests] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [companyResearch, setCompanyResearch] =
    useState<CompanyResearchResult | null>(null);
  const [profile, setProfile] = useState<VisitorProfile>({});
  const [featuredNames, setFeaturedNames] = useState<string[]>([]);
  const [pageStatus, setPageStatus] = useState<
    "setup" | "researching" | "building" | "ready"
  >("setup");
  const [buildNote, setBuildNote] = useState<string | null>(null);
  const researchPromiseRef = useRef<Promise<CompanyResearchResult | null> | null>(
    null,
  );
  const [speakTrigger, setSpeakTrigger] = useState(0);
  const [pageRevealSpeakKey, setPageRevealSpeakKey] = useState(0);
  const pageRevealQueuedRef = useRef(false);
  const [stepCueKey, setStepCueKey] = useState(0);
  const [embedInstanceKey, setEmbedInstanceKey] = useState(0);
  const [tavusMemoryKey, setTavusMemoryKey] = useState(getOrCreateTavusMemorySessionId);
  const [showInputBar, setShowInputBar] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const deployment = deploymentId?.trim() ?? "";

  useEffect(() => {
    const session = readWizardSession();
    const stored = readStoredProfile();
    if (session?.name) setName(session.name);
    if (session?.email) setEmail(session.email);
    if (session?.company) setCompany(session.company);
    if (session?.researchConsent != null) setResearchConsent(session.researchConsent);
    if (session?.role) setRole(session.role);
    if (session?.interests?.length) setInterests(session.interests);
    if (stored) {
      setProfile(stored);
      if (stored.name && !session?.name) setName(stored.name);
      if (stored.company && !session?.company) setCompany(stored.company);
      if (stored.role && !session?.role) setRole(stored.role);
      if (stored.interests?.length && !session?.interests?.length) {
        setInterests(stored.interests);
      }
    }
    setHydrated(true);
  }, []);
  const siteKnowledge = useMemo(
    () =>
      buildSiteKnowledgeForGuide(
        defaultContent.sections,
        defaultContent.products,
      ),
    [defaultContent.sections, defaultContent.products],
  );

  const flowProgress = useMemo(
    () => ({
      phase,
      name,
      email,
      company,
      role,
      interestCount: interests.length,
    }),
    [phase, name, email, company, role, interests.length],
  );

  const coachPrompt = useMemo(
    () => buildWelcomeCoachPrompt(flowProgress),
    [flowProgress],
  );

  const stepCueScript = useMemo(
    () => buildVisitorStepScript(flowProgress),
    [flowProgress],
  );

  useEffect(() => {
    if (phase === "intro" || phase === "building") return;
    setStepCueKey((k) => k + 1);
  }, [phase]);

  const speakMoment = useMemo((): "setup" | "building" | "page_reveal" => {
    if (pageStatus === "ready") return "page_reveal";
    if (pageStatus === "building" || pageStatus === "researching") return "building";
    return "setup";
  }, [pageStatus]);

  const speakThisAloud = useMemo(() => {
    if (pageStatus === "ready" && featuredNames.length > 0) {
      return buildSpokenPageRevealBrief(
        profile,
        companyResearch,
        featuredNames,
      );
    }
    return buildSpokenVisitorBrief(profile, companyResearch, featuredNames);
  }, [profile, companyResearch, featuredNames, pageStatus]);

  const palSpeakTrigger =
    pageStatus === "ready" ? pageRevealSpeakKey : speakTrigger;

  const tavusContext = useMemo(
    () =>
      buildTavusContextJson({
        profile,
        research: companyResearch,
        featuredProductNames: featuredNames,
        authorizedSiteContent: siteKnowledge,
        pageStatus,
        buildNote,
        speakThisAloud,
        speakTrigger: palSpeakTrigger,
        speakMoment,
        coachPrompt,
        welcomeFlow: {
          step: phase,
          completed: welcomeFlowCompleted(flowProgress),
        },
      }),
    [
      profile,
      companyResearch,
      featuredNames,
      siteKnowledge,
      pageStatus,
      buildNote,
      speakThisAloud,
      palSpeakTrigger,
      speakMoment,
      coachPrompt,
      phase,
      flowProgress,
    ],
  );

  const customGreeting = useMemo(
    () =>
      "Hi — I'm your xLM video guide. I'll help personalize this site for you. Let's start with your name.",
    [],
  );

  useEffect(() => {
    if (phase !== "intro") return;
    const t = window.setTimeout(() => {
      setShowInputBar(true);
      setPhase("name");
    }, 2200);
    return () => window.clearTimeout(t);
  }, [phase]);

  const bumpSpeakTrigger = useCallback(() => {
    setSpeakTrigger((n) => n + 1);
  }, []);

  /** Single page-reveal monologue — fired when homepage opens (dock), not when build completes. */
  const nudgePageRevealSpeech = useCallback(() => {
    if (pageStatus !== "ready" || featuredNames.length === 0) return;
    if (pageRevealQueuedRef.current) return;
    pageRevealQueuedRef.current = true;
    setPageRevealSpeakKey((n) => n + 1);
  }, [pageStatus, featuredNames]);

  useEffect(() => {
    if (pageStatus !== "ready") {
      pageRevealQueuedRef.current = false;
    }
  }, [pageStatus]);

  const runCompanyResearch = useCallback(
    (partial: VisitorProfile) => {
      if (!researchConsent || !partial.company?.trim()) {
        return Promise.resolve(null);
      }
      setPageStatus("researching");
      setStatusLine(`Researching ${partial.company} and matching xLM services…`);
      const p = fetchCompanyResearch(partial).then((r) => {
        setCompanyResearch(r);
        if (r?.companyFound) {
          setStatusLine(`Company context loaded for ${partial.company}.`);
        } else {
          setStatusLine(
            `Light public detail for ${partial.company} — matching xLM modules to your role and interests.`,
          );
        }
        return r;
      });
      researchPromiseRef.current = p;
      return p;
    },
    [researchConsent],
  );

  const onRoleSelect = useCallback(
    (value: RoleSelectionValue) => {
      setRole(value);
      setError(null);
      const nextProfile: VisitorProfile = { ...profile, role: value, interests };
      setProfile(nextProfile);
      persistVisitorProfile(nextProfile);
      syncWizardProfile(nextProfile);
      writeWizardSession({ role: value, interests, researchConsent });
      submitLeadProgress({
        stage: "preferences",
        name: nextProfile.name,
        email: email.trim() || undefined,
        company: nextProfile.company,
        companyDomain: nextProfile.companyDomain ?? undefined,
        researchConsent,
        role: value,
        interests,
      });
      if (!profile.company?.trim() || !researchConsent) {
        setPhase("interests");
        return;
      }
      void runCompanyResearch({ ...profile, role: value, interests });
      setPhase("interests");
    },
    [
      profile,
      researchConsent,
      interests,
      email,
      runCompanyResearch,
      syncWizardProfile,
    ],
  );

  const toggleInterest = useCallback(
    (value: string) => {
      const next = interests.includes(value)
        ? interests.filter((v) => v !== value)
        : [...interests, value];
      setInterests(next);
      const nextProfile: VisitorProfile = {
        ...profile,
        role: role || undefined,
        interests: next,
      };
      persistVisitorProfile(nextProfile);
      writeWizardSession({ interests: next, role: role || undefined, researchConsent });
      syncWizardProfile(nextProfile);
    },
    [interests, profile, role, researchConsent, syncWizardProfile],
  );

  const setResearchConsentStored = useCallback((value: boolean) => {
    setResearchConsent(value);
    writeWizardSession({ researchConsent: value });
  }, []);

  const saveIdentityProfile = useCallback(
    (
      nextProfile: VisitorProfile,
      workEmail: string,
      meta?: { enrichmentSource?: "hubspot" | "apollo" | "domain_guess" },
    ) => {
      setProfile(nextProfile);
      persistVisitorProfile(nextProfile);
      syncWizardProfile(nextProfile);
      writeWizardSession({
        name: nextProfile.name ?? "",
        email: workEmail.trim(),
        company: nextProfile.company ?? "",
        companyDomain: nextProfile.companyDomain ?? undefined,
        enrichmentSource: meta?.enrichmentSource,
        researchConsent,
      });
      submitLeadProgress({
        stage: "identity",
        name: nextProfile.name,
        email: workEmail.trim(),
        company: nextProfile.company,
        companyDomain: nextProfile.companyDomain ?? undefined,
        enrichmentSource: meta?.enrichmentSource,
        researchConsent,
      });
    },
    [syncWizardProfile, researchConsent],
  );

  const submitInputStep = useCallback(async (spokenOverride?: string) => {
    setError(null);
    const raw = (spokenOverride ?? inputValue).trim();

    if (phase === "name") {
      const v = cleanSpokenName(raw) || raw;
      if (!v) {
        setError("Please enter your name.");
        return;
      }
      const safeName = sanitizeProfileText(v);
      setName(safeName);
      setInputValue("");
      persistVisitorProfile({ name: safeName });
      writeWizardSession({ name: safeName, researchConsent });
      submitLeadProgress({ stage: "name", name: safeName });
      setPhase("email");
      return;
    }

    if (phase === "email") {
      const v = normalizeSpeechToEmail(raw);
      setInputValue(v);
      const emailErr = validateWorkEmail(v);
      if (emailErr) {
        setError(emailErr);
        return;
      }
      setBusy(true);
      setStatusLine("Looking up your company from your work email…");
      try {
        const res = await fetch(
          "/api/enrich-email",
          withVisitorToken({
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: v }),
          }),
        );
        const data = (await res.json()) as {
          error?: string;
          companyName?: string;
          companyDomain?: string;
          source?: string;
          personTitle?: string;
          personName?: string;
          industry?: string;
          companyAbout?: string;
          crmSummary?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Could not verify email.");
          return;
        }
        setEmail(v);
        const domain =
          data.companyDomain?.trim() ||
          corporateDomainFromWorkEmail(v) ||
          deriveCompanyDomainFromEmail(v) ||
          undefined;
        const inferred = domain ? inferCompanyLabelFromDomain(domain) : "";
        const companyPrefill =
          data.companyName?.trim() || company.trim() || inferred;
        if (!companyPrefill) {
          setError("We could not resolve your company from that email.");
          return;
        }
        setCompany(companyPrefill);
        setInputValue("");
        const identity: VisitorProfile = {
          name: sanitizeProfileText(name),
          company: sanitizeProfileText(companyPrefill),
          companyDomain: domain,
          ...(data.personTitle?.trim()
            ? { lookingFor: data.personTitle.trim() }
            : {}),
          ...(data.industry?.trim()
            ? { industry: sanitizeProfileText(data.industry) }
            : {}),
          ...(data.companyAbout?.trim()
            ? { companyAbout: sanitizeProfileText(data.companyAbout).slice(0, 500) }
            : {}),
          ...(data.crmSummary?.trim()
            ? { crmSummary: data.crmSummary.trim().slice(0, 600) }
            : {}),
        };
        saveIdentityProfile(identity, v);
        setStatusLine(`Thanks — we'll personalize this experience for ${companyPrefill}.`);
        await new Promise((r) => window.setTimeout(r, 400));
        setPhase("role");
      } catch {
        setError("Company lookup failed. Try again.");
      } finally {
        setBusy(false);
      }
      return;
    }
  }, [phase, inputValue, name, company, saveIdentityProfile, researchConsent]);

  const finishPersonalization = useCallback(async () => {
      setError(null);
      if (!role) {
        setError("Pick the role closest to yours.");
        return;
      }
      if (interests.length === 0) {
        setError("Pick at least one interest.");
        return;
      }

      const payload: VisitorProfile = {
        ...profile,
        role,
        interests,
      };

      persistVisitorProfile(payload);
      writeWizardSession({
        name: payload.name ?? "",
        email: email.trim(),
        company: payload.company ?? "",
        companyDomain: payload.companyDomain ?? undefined,
        role,
        interests,
        researchConsent,
      });
      submitLeadProgress({
        stage: "complete",
        name: payload.name,
        email: email.trim(),
        company: payload.company,
        companyDomain: payload.companyDomain ?? undefined,
        researchConsent,
        role,
        interests,
      });

      setBusy(true);
      setBuildingPage(true);
      setPhase("building");
      setPageStatus("building");
      setStatusLine("Personalizing your page and applying company context…");
      syncWizardProfile(payload);

      try {
        let research = companyResearch;
        if (researchConsent && payload.company?.trim()) {
          const inFlight = researchPromiseRef.current;
          research = inFlight
            ? await inFlight
            : await fetchCompanyResearch(payload);
          if (!research) {
            research = await fetchCompanyResearch(payload);
          }
          setCompanyResearch(research);
        }

        const data = await fetchBuildPage(
          payload,
          research,
          defaultContent.products,
          defaultContent.productOrder,
        );
        applyBuildPage(data, payload);
        const names = featuredProductLabels(
          data.featuredProducts,
          data.products ?? defaultContent.products,
        );
        if (data.companyResearch) setCompanyResearch(data.companyResearch);
        setFeaturedNames(names);
        setProfile(payload);
        persistVisitorProfile(payload);
        setPageStatus("ready");
        setPhase("complete");
        const aiBusy = data.aiError || Boolean(data.error);
        setBuildNote(
          aiBusy
            ? "Page uses your role-based layout; AI compose was slow but the site is updated."
            : null,
        );
        setStatusLine(
          names.length >= 2
            ? `Page ready — featured ${names[0]} and ${names[1]}.`
            : "Your page is ready.",
        );
      } catch {
        setError("Could not personalize the page. Try again.");
        setPhase("interests");
        setPageStatus("setup");
      } finally {
        setBusy(false);
        setBuildingPage(false);
      }
    },
    [
      role,
      interests,
      profile,
      companyResearch,
      researchConsent,
      email,
      syncWizardProfile,
      defaultContent.products,
      defaultContent.productOrder,
      applyBuildPage,
    ],
  );

  const applyVoiceUtterance = useCallback(
    async (spoken: string) => {
      const text = spoken.trim();
      if (!text || busy) return;
      setError(null);

      if (phase === "name" || phase === "email") {
        setInputValue(
          phase === "email" ? normalizeSpeechToEmail(text) : cleanSpokenName(text) || text,
        );
        setStatusLine("Got it — saving what you said…");
        await submitInputStep(text);
        return;
      }

      if (phase === "role") {
        const matched = matchRoleFromSpeech(text);
        if (matched) {
          setStatusLine("Matched your role from voice.");
          onRoleSelect(matched);
          return;
        }
        setError(
          "Say a role like quality, validation, IT, lab, manufacturing, or executive.",
        );
        return;
      }

      if (phase === "interests") {
        if (speechImpliesFinish(text)) {
          if (interests.length > 0) {
            void finishPersonalization();
          } else {
            setError("Pick at least one interest first, then say done.");
          }
          return;
        }
        const picks = matchInterestsFromSpeech(text);
        if (picks.length === 0) {
          setError(
            "Say priorities like validation, monitoring, compliance, or cost — or tap the cards.",
          );
          return;
        }
        for (const value of picks) {
          if (!interests.includes(value)) toggleInterest(value);
        }
        setStatusLine(`Added: ${picks.join(", ")}. Say “done” or tap Build my page.`);
      }
    },
    [
      phase,
      busy,
      submitInputStep,
      onRoleSelect,
      interests,
      toggleInterest,
      finishPersonalization,
    ],
  );

  const resetWizard = useCallback(() => {
    clearStoredPageState();
    showGeneralSite();
    setPhase("intro");
    setInputValue("");
    setName("");
    setEmail("");
    setCompany("");
    setResearchConsent(true);
    setRole("");
    setInterests([]);
    setError(null);
    setStatusLine(null);
    setCompanyResearch(null);
    setProfile({});
    setFeaturedNames([]);
    setPageStatus("setup");
    setBuildNote(null);
    researchPromiseRef.current = null;
    setSpeakTrigger(0);
    setPageRevealSpeakKey(0);
    pageRevealQueuedRef.current = false;
    setStepCueKey(0);
    setTavusMemoryKey(rotateTavusMemorySessionId());
    setEmbedInstanceKey((k) => k + 1);
    setShowInputBar(false);
    window.setTimeout(() => setShowInputBar(true), 2200);
    window.setTimeout(() => setPhase("name"), 2200);
  }, [showGeneralSite]);

  return {
    deployment,
    phase,
    showInputBar,
    inputValue,
    setInputValue,
    name,
    email,
    company,
    researchConsent,
    setResearchConsent: setResearchConsentStored,
    hydrated,
    role,
    interests,
    error,
    busy,
    statusLine,
    pageStatus,
    coachPrompt,
    tavusContext,
    customGreeting,
    speakTrigger: pageRevealSpeakKey,
    speakMoment,
    nudgePageRevealSpeech,
    speakThisAloud,
    embedInstanceKey,
    tavusMemoryKey,
    submitInputStep,
    applyVoiceUtterance,
    onRoleSelect,
    toggleInterest,
    finishPersonalization,
    resetWizard,
    stepCueKey,
    stepCueScript,
  };
}