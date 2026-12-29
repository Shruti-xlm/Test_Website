"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { CompanyResearchResult, RoleSelectionValue, VisitorProfile } from "@/sanity/types";
import { usePersonalization } from "@/context/PersonalizationContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import {
  deriveCompanyDomainFromEmail,
  inferCompanyLabelFromDomain,
  validateWorkEmail,
} from "@/lib/company-domain";
import { sanitizeProfileText } from "@/lib/visitor-context";
import { ROLE_CHAT_OPTIONS } from "@/lib/roles";
import { persistVisitorProfile } from "@/lib/profile-storage";
import { clearStoredPageState } from "@/lib/page-storage";
import { TavusEmbedPanel } from "@/components/tavus/TavusEmbedPanel";
import {
  buildSiteKnowledgeForGuide,
  buildSpokenPageRevealBrief,
  buildSpokenVisitorBrief,
  buildTavusContextJson,
  fetchBuildPage,
  fetchCompanyResearch,
} from "@/lib/guide-personalize";
import { featuredProductLabels } from "@/lib/sync-personalization";

const INTEREST_OPTIONS = [
  { label: "Faster validation", value: "validation" },
  { label: "Monitoring", value: "monitoring" },
  { label: "Audit & compliance", value: "compliance" },
  { label: "Cost savings", value: "cost" },
] as const;

const INDUSTRY_OPTIONS = [
  { label: "Pharma", value: "pharma" },
  { label: "Biotech", value: "biotech" },
  { label: "Medical devices", value: "meddevice" },
  { label: "CDMO / CRO", value: "cdmo" },
] as const;

type CardStep = 1 | 2 | "ready";

export function TavusGuide({ deploymentId }: { deploymentId?: string }) {
  const {
    applyBuildPage,
    syncWizardProfile,
    showGeneralSite,
    setBuildingPage,
    defaultContent,
  } = usePersonalization();

  const [open, setOpen] = useState(false);
  const [cardStep, setCardStep] = useState<CardStep>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [researchConsent, setResearchConsent] = useState(true);
  const [role, setRole] = useState<RoleSelectionValue | "">("");
  const [interests, setInterests] = useState<string[]>([]);
  const [industry, setIndustry] = useState("");
  const [lookingFor, setLookingFor] = useState("");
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
  /** Keep Tavus embed mounted after first open so Daily audio worklets are not aborted on close. */
  const [guideSessionActive, setGuideSessionActive] = useState(false);
  const [embedInstanceKey, setEmbedInstanceKey] = useState(0);
  const [tavusMemoryKey, setTavusMemoryKey] = useState("anonymous");

  const deployment = deploymentId?.trim() ?? "";
  const siteKnowledge = useMemo(
    () =>
      buildSiteKnowledgeForGuide(
        defaultContent.sections,
        defaultContent.products,
      ),
    [defaultContent.sections, defaultContent.products],
  );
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
        speakTrigger,
        speakMoment,
      }),
    [
      profile,
      companyResearch,
      featuredNames,
      siteKnowledge,
      pageStatus,
      buildNote,
      speakThisAloud,
      speakTrigger,
      speakMoment,
    ],
  );

  const customGreeting = useMemo(() => {
    const n = name.trim();
    if (speakMoment === "page_reveal" && speakTrigger > 0 && speakThisAloud) {
      return speakThisAloud;
    }
    return n
      ? `Hi ${n} — I'm your xLM video guide. Use the cards beside me for your work email and interests; I'll personalize the page as you go.`
      : "Hi — I'm your xLM video guide. Enter your name and work email on the card, then tell me your role and interests.";
  }, [name, speakMoment, speakThisAloud, speakTrigger]);

  const reset = useCallback(() => {
    clearStoredPageState();
    showGeneralSite();
    setCardStep(1);
    setName("");
    setEmail("");
    setCompany("");
    setResearchConsent(true);
    setRole("");
    setInterests([]);
    setIndustry("");
    setLookingFor("");
    setError(null);
    setStatusLine(null);
    setCompanyResearch(null);
    setProfile({});
    setFeaturedNames([]);
    setPageStatus("setup");
    setBuildNote(null);
    researchPromiseRef.current = null;
    setSpeakTrigger(0);
    setTavusMemoryKey("anonymous");
    setEmbedInstanceKey((k) => k + 1);
    setGuideSessionActive(false);
    setOpen(false);
  }, [showGeneralSite]);

  const bumpSpeakTrigger = useCallback(() => {
    setSpeakTrigger((n) => n + 1);
  }, []);

  const runCompanyResearch = useCallback(
    (partial: VisitorProfile) => {
      if (!researchConsent || !partial.company?.trim()) {
        return Promise.resolve(null);
      }
      setPageStatus("researching");
      setStatusLine(`Searching public news for ${partial.company}…`);
      const p = fetchCompanyResearch(partial).then((r) => {
        setCompanyResearch(r);
        if (r?.companyFound) {
          setStatusLine(`Company context loaded for ${partial.company}.`);
        } else {
          setStatusLine(
            `No verified recent news for ${partial.company} — tailoring by role and interests.`,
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
      if (!profile.company?.trim() || !researchConsent) return;
      void runCompanyResearch({ ...profile, role: value, interests });
    },
    [profile, researchConsent, interests, runCompanyResearch],
  );

  const toggleInterest = (value: string) => {
    setInterests((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    );
  };

  const onIdentityContinue = async () => {
    setError(null);
    const emailErr = validateWorkEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    const domain = deriveCompanyDomainFromEmail(email);
    const companyLabel =
      company.trim() ||
      (domain ? inferCompanyLabelFromDomain(domain) : "");

    if (!companyLabel) {
      setError("Enter your company name (we could not infer it from email).");
      return;
    }

    setBusy(true);
    setStatusLine("Saving your details…");

    const nextProfile: VisitorProfile = {
      name: sanitizeProfileText(name),
      company: sanitizeProfileText(companyLabel),
      companyDomain: domain ?? undefined,
    };
    setProfile(nextProfile);
    setTavusMemoryKey(email.trim().toLowerCase());
    persistVisitorProfile(nextProfile);
    syncWizardProfile(nextProfile);

    void fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: nextProfile.name,
        company: nextProfile.company,
        email: email.trim(),
      }),
    }).catch(() => undefined);

    setBusy(false);
    setStatusLine(null);
    setCardStep(2);
  };

  const onPreferencesFinish = async () => {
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
      industry: industry || undefined,
      lookingFor: lookingFor.trim()
        ? sanitizeProfileText(lookingFor)
        : undefined,
    };

    setBusy(true);
    setBuildingPage(true);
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
      setCardStep("ready");
      setPageStatus("ready");
      // After React paints the personalized homepage, prompt PAL to speak the reveal script.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          bumpSpeakTrigger();
        });
      });
      const aiBusy = data.aiError || Boolean(data.error);
      setBuildNote(
        aiBusy
          ? "Page uses your role-based layout; AI compose was slow but the site is updated."
          : null,
      );
      setStatusLine(
        names.length >= 2
          ? `Page ready — featured ${names[0]} and ${names[1]}. Ask me about them in the video.`
          : "Your page is ready.",
      );
    } catch {
      setError("Could not personalize the page. Try again or use Reset.");
      setStatusLine(null);
      setPageStatus("setup");
    } finally {
      setBusy(false);
      setBuildingPage(false);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-end px-4 sm:px-6">
      <div className="pointer-events-auto flex flex-col items-end gap-3">
        {guideSessionActive ? (
          <div
            className={cn(
              "chat-messenger-panel flex max-h-[min(42rem,calc(100dvh-5rem))] w-[min(calc(100vw-1.5rem),44rem)] flex-col overflow-hidden border border-ink-200/90 bg-surface shadow-[var(--shadow-2)]",
              !open && "hidden",
            )}
            aria-hidden={!open}
          >
            <header
              className="flex shrink-0 items-center justify-between border-b border-ink-200 px-4 py-3"
              style={{ background: "var(--gradient-brand-band)" }}
            >
              <div>
                <p className="text-body font-bold text-on-primary">xLM Video Guide</p>
                <p className="text-caption text-blue-100/95">
                  Video + cards · work email · dynamic page
                </p>
              </div>
              <button
                type="button"
                aria-label="Close guide"
                onClick={() => setOpen(false)}
                className="rounded-xs border border-white/25 bg-white/10 px-2.5 py-1 text-caption font-bold text-on-primary"
              >
                Close
              </button>
            </header>

            <div className="grid min-h-0 flex-1 gap-0 md:grid-cols-2">
              <div className="border-b border-ink-200 bg-ink-950 p-2 md:border-b-0 md:border-r">
                {deployment ? (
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
                    className="h-full w-full overflow-hidden rounded-xs"
                  />
                ) : (
                  <div className="flex aspect-video items-center justify-center rounded-xs border border-dashed border-ink-600 bg-ink-900 p-4 text-center text-body-sm text-ink-300">
                    Add{" "}
                    <code className="text-ink-100">NEXT_PUBLIC_TAVUS_DEPLOYMENT_ID</code>{" "}
                    to `.env.local` to load the video guide.
                  </div>
                )}
              </div>

              <div className="flex min-h-0 flex-col overflow-y-auto p-4">
                <Badge tone="info" className="mb-3 w-fit">
                  Step {cardStep === "ready" ? 3 : cardStep} of 3
                </Badge>

                {cardStep === 1 ? (
                  <IdentityCard
                    name={name}
                    setName={setName}
                    email={email}
                    setEmail={(v) => {
                      setEmail(v);
                      const d = deriveCompanyDomainFromEmail(v);
                      if (d && !company.trim()) {
                        setCompany(inferCompanyLabelFromDomain(d));
                      }
                    }}
                    company={company}
                    setCompany={setCompany}
                    researchConsent={researchConsent}
                    setResearchConsent={setResearchConsent}
                    error={error}
                    busy={busy}
                    onContinue={() => void onIdentityContinue()}
                  />
                ) : null}

                {cardStep === 2 ? (
                  <PreferencesCard
                    role={role}
                    onRoleSelect={onRoleSelect}
                    interests={interests}
                    toggleInterest={toggleInterest}
                    industry={industry}
                    setIndustry={setIndustry}
                    lookingFor={lookingFor}
                    setLookingFor={setLookingFor}
                    error={error}
                    busy={busy}
                    onBack={() => setCardStep(1)}
                    onFinish={() => void onPreferencesFinish()}
                  />
                ) : null}

                {cardStep === "ready" ? (
                  <div className="space-y-3 text-body-sm text-ink-700">
                    <p className="font-semibold text-ink-950">You&apos;re all set</p>
                    <p>
                      Talk to the guide about {featuredNames.join(", ") || "xLM modules"}{" "}
                      — your homepage matches your role and interests.
                    </p>
                    {statusLine ? (
                      <p className="text-caption text-ink-500">{statusLine}</p>
                    ) : null}
                  </div>
                ) : null}

                {statusLine && cardStep !== "ready" ? (
                  <p className="mt-3 text-caption text-ink-500">{statusLine}</p>
                ) : null}
              </div>
            </div>

            <footer className="flex shrink-0 justify-between border-t border-ink-100 px-4 py-2">
              <p className="text-micro text-ink-500">Work email only · demo site</p>
              <button
                type="button"
                onClick={reset}
                className="text-micro font-bold text-primary underline-offset-2 hover:underline"
              >
                Reset
              </button>
            </footer>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => {
            setGuideSessionActive(true);
            setOpen((v) => !v);
          }}
          aria-expanded={open}
          className={cn(
            "chat-fab flex size-[3.75rem] shrink-0 items-center justify-center border-2",
            open
              ? "border-ink-200 bg-surface text-ink-800"
              : "chat-launcher-pulse border-primary bg-primary text-on-primary",
          )}
        >
          <span className="sr-only">{open ? "Close video guide" : "Open video guide"}</span>
          <VideoIcon className="size-7" />
        </button>
      </div>
    </div>
  );
}

function IdentityCard({
  name,
  setName,
  email,
  setEmail,
  company,
  setCompany,
  researchConsent,
  setResearchConsent,
  error,
  busy,
  onContinue,
}: {
  name: string;
  setName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  company: string;
  setCompany: (v: string) => void;
  researchConsent: boolean;
  setResearchConsent: (v: boolean) => void;
  error: string | null;
  busy: boolean;
  onContinue: () => void;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-card-title font-bold text-ink-950">About you</h2>
      <p className="text-body-sm text-ink-600">
        Use your <strong>work email</strong> so we can suggest your company (no Gmail /
        Yahoo / personal Outlook).
      </p>
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Full name"
        aria-label="Full name"
        disabled={busy}
      />
      <Input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@company.com"
        aria-label="Work email"
        disabled={busy}
      />
      <Input
        value={company}
        onChange={(e) => setCompany(e.target.value)}
        placeholder="Company name"
        aria-label="Company name"
        disabled={busy}
      />
      <label className="flex cursor-pointer items-start gap-2 text-caption text-ink-700">
        <input
          type="checkbox"
          checked={researchConsent}
          onChange={(e) => setResearchConsent(e.target.checked)}
          className="mt-0.5 size-4 accent-primary"
          disabled={busy}
        />
        <span>
          Check public news about my company to help tailor recommendations (optional).
        </span>
      </label>
      {error ? (
        <p className="text-caption text-warning" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="button" className="w-full" disabled={busy} onClick={onContinue}>
        Continue
      </Button>
    </div>
  );
}

function PreferencesCard({
  role,
  onRoleSelect,
  interests,
  toggleInterest,
  industry,
  setIndustry,
  lookingFor,
  setLookingFor,
  error,
  busy,
  onBack,
  onFinish,
}: {
  role: RoleSelectionValue | "";
  onRoleSelect: (v: RoleSelectionValue) => void;
  interests: string[];
  toggleInterest: (v: string) => void;
  industry: string;
  setIndustry: (v: string) => void;
  lookingFor: string;
  setLookingFor: (v: string) => void;
  error: string | null;
  busy: boolean;
  onBack: () => void;
  onFinish: () => void;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-card-title font-bold text-ink-950">Your priorities</h2>
      <p className="text-micro font-bold uppercase tracking-wider text-ink-500">Role</p>
      <div className="flex max-h-36 flex-col gap-2 overflow-y-auto">
        {ROLE_CHAT_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            disabled={busy}
            onClick={() => onRoleSelect(opt.value)}
            className={cn(
              "chat-option rounded-xs border px-3 py-2 text-left text-body-sm font-medium",
              role === opt.value
                ? "border-primary bg-blue-50 text-primary"
                : "border-ink-200 bg-surface text-ink-800",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <p className="text-micro font-bold uppercase tracking-wider text-ink-500">
        Interests (pick one or more)
      </p>
      <div className="flex flex-wrap gap-2">
        {INTEREST_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            disabled={busy}
            onClick={() => toggleInterest(opt.value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-caption font-semibold",
              interests.includes(opt.value)
                ? "border-primary bg-primary text-on-primary"
                : "border-ink-200 bg-surface text-ink-700",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <p className="text-micro font-bold uppercase tracking-wider text-ink-500">
        Industry (optional)
      </p>
      <div className="flex flex-wrap gap-2">
        {INDUSTRY_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            disabled={busy}
            onClick={() => setIndustry(industry === opt.value ? "" : opt.value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-caption font-semibold",
              industry === opt.value
                ? "border-primary bg-blue-50 text-primary"
                : "border-ink-200 text-ink-700",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <Input
        value={lookingFor}
        onChange={(e) => setLookingFor(e.target.value)}
        placeholder="What are you hoping to solve? (optional)"
        aria-label="What are you hoping to solve"
        disabled={busy}
      />
      {error ? (
        <p className="text-caption text-warning" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="button" variant="secondary" disabled={busy} onClick={onBack}>
          Back
        </Button>
        <Button type="button" className="flex-1" disabled={busy} onClick={onFinish}>
          Personalize page
        </Button>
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