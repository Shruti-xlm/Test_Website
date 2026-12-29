import type {
  BuildPageResponse,
  CompanyResearchResult,
  ProductDocument,
  SectionDocument,
  VisitorProfile,
} from "@/sanity/types";
import { buildPersonalizationSnapshot } from "@/lib/sync-personalization";
import { buildChatKnowledgeContext } from "@/lib/sanity-catalog";
import { withVisitorToken } from "@/lib/visitor-token";
import { isPeerVendorInsight } from "@/lib/company-research-display";

function clampWords(text: string, maxWords: number): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, maxWords)
    .join(" ");
}

function formatFeaturedPair(featuredProductNames: string[]): string {
  const names = featuredProductNames.map((n) => n.trim()).filter(Boolean);
  if (names.length === 0) {
    return "the featured xLM modules on your homepage";
  }
  if (names.length === 1) return names[0]!;
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  if (names.length === 3) {
    return `${names[0]}, ${names[1]}, and ${names[2]}`;
  }
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

/** Early wizard copy before the homepage has updated. */
export function buildSpokenVisitorBrief(
  profile: VisitorProfile,
  research: CompanyResearchResult | null,
  featuredProductNames: string[],
): string {
  const name = profile.name?.trim() || "there";
  const company = profile.company?.trim() || "your company";
  const role = profile.role?.replace(/_/g, " ") ?? "your role";
  const featured = formatFeaturedPair(featuredProductNames);

  if (!research) {
    return clampWords(
      `${name}, after you choose your role I'll research public information about ${company} and connect it to relevant xLM modules on this site.`,
      45,
    );
  }

  const insight = research.insight;

  if (isPeerVendorInsight(insight)) {
    return clampWords(
      `${name}, ${company} is known for digital validation and quality technology in life sciences. ` +
        `You may want to explore how xLM's ${featured} compare for lifecycle validation, GxP evidence, and monitoring — ` +
        `I've personalized this demo for your ${role} focus. Ask me about cIV or cIGA anytime.`,
      55,
    );
  }

  const verified =
    research.companyFound && insight?.researchStatus === "verified";

  if (verified) {
    const theme =
      insight?.internalEvidence?.newsSummary?.trim() ||
      insight?.newsSummary?.trim() ||
      insight?.observation?.trim() ||
      research.summary?.trim() ||
      "work in regulated life sciences and manufacturing";

    const rec = insight?.recommendations?.[0];
    const moduleHint = rec
      ? `${rec.productCode ?? ""} ${rec.product}`.trim()
      : featured;

    return clampWords(
      `${name}, from public sources it looks like ${company} is active around ${theme}. ` +
        `On this site we surface ${moduleHint} and related xLM services that often align with that kind of work for someone in ${role}. ` +
        `The page behind you is updated — ask me what any module does.`,
      60,
    );
  }

  const noNews = insight?.researchStatus === "no_news" || !research.companyFound;
  if (noNews) {
    return clampWords(
      `${name}, we didn't find much fresh press for ${company}, so we matched the page to your ${role} role and interests. ` +
        `Featured xLM services for you: ${featured}. Ask me to walk through cIV, cIGA, or anything on your page.`,
      50,
    );
  }

  return clampWords(
    `${name}, I've used your profile for ${company} to personalize this demo. Featured: ${featured}. What would you like to explore first?`,
    40,
  );
}

/**
 * Spoken when `pageStatus` is ready — tie company findings to modules now visible on the site.
 */
export function buildSpokenPageRevealBrief(
  profile: VisitorProfile,
  research: CompanyResearchResult | null,
  featuredProductNames: string[],
): string {
  const name = profile.name?.trim() || "there";
  const company = profile.company?.trim() || "your company";
  const role = profile.role?.replace(/_/g, " ") ?? "your role";
  const featured = formatFeaturedPair(featuredProductNames);
  const recs = research?.insight?.recommendations ?? [];

  const servicePitch = (code: string, why: string | undefined) => {
    const w = why?.trim();
    if (!w) return code;
    const short = w.split(/[.!]/)[0]?.trim() ?? w;
    return `${code} — ${short}`;
  };

  if (research && isPeerVendorInsight(research.insight)) {
    return clampWords(
      `${name}, your personalized page is open. We read about ${company} — you're in digital validation and quality technology. ` +
        `xLM Continuous Intelligence can help your team with lifecycle validation, GxP evidence, and operational monitoring alongside that kind of work. ` +
        `On the main page we highlighted ${featured} for your ${role} focus — I'm in the bottom-right corner; scroll and ask how each module could help ${company}.`,
      82,
    );
  }

  const verified =
    research?.companyFound && research.insight?.researchStatus === "verified";

  if (verified && research) {
    const insight = research.insight;
    const finding =
      insight?.newsSummary?.trim() ||
      insight?.observation?.trim() ||
      insight?.internalEvidence?.newsSummary?.trim() ||
      research.summary?.trim() ||
      "work in regulated life sciences and manufacturing";

    const topRec = recs[0];
    const moduleLine = topRec
      ? servicePitch(
          (topRec.productCode ?? topRec.product).trim(),
          topRec.why,
        )
      : featured;

    return clampWords(
      `${name}, your page is ready. From public research on ${company}: ${finding}. ` +
        `Given that context and your ${role} role, xLM Continuous Intelligence is meant to help teams like yours with validation, GxP assurance, and manufacturing quality — without claiming we know your internal roadmap. ` +
        `We featured ${featured} on your homepage; ${moduleLine} is a strong place to start. ` +
        `I'm docked in the bottom-right — browse the page and ask how any product would help ${company}.`,
      95,
    );
  }

  const noNews =
    !research ||
    research.insight?.researchStatus === "no_news" ||
    !research.companyFound;

  if (noNews) {
    return clampWords(
      `${name}, your homepage is live. We looked up ${company}; public detail was limited, so we matched xLM from your ${role} role and interests. ` +
        `xLM Continuous Intelligence helps regulated teams with validation orchestration, audit readiness, and plant monitoring — see ${featured} on the main page. ` +
        `I'm in the corner — ask me how any of those would support ${company}.`,
      82,
    );
  }

  return clampWords(
    `${name}, your page is open for ${company}. xLM Continuous Intelligence can support your ${role} priorities with validation, compliance, and operations modules — we've highlighted ${featured}. ` +
      `I'm in the bottom-right; tell me which product you want explained for your team.`,
    70,
  );
}

export async function fetchCompanyResearch(
  profile: VisitorProfile,
): Promise<CompanyResearchResult | null> {
  const company = profile.company?.trim();
  if (!company) return null;

  try {
    const res = await fetch(
      "/api/company-research",
      withVisitorToken({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          companyDomain: profile.companyDomain,
          role: profile.role,
          interests: profile.interests,
          visitorName: profile.name?.trim(),
          email: profile.email?.trim(),
        }),
      }),
    );
    if (!res.ok) return null;
    return (await res.json()) as CompanyResearchResult;
  } catch {
    return null;
  }
}

export async function fetchBuildPage(
  profile: VisitorProfile,
  companyResearch: CompanyResearchResult | null,
  defaultProducts: ProductDocument[],
  defaultProductOrder: string[],
): Promise<BuildPageResponse & { error?: string }> {
  const snapshot = buildPersonalizationSnapshot(
    profile,
    companyResearch,
    defaultProducts,
    defaultProductOrder,
  );

  const res = await fetch(
    "/api/build-page",
    withVisitorToken({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile,
        companyResearch: snapshot.companyResearch,
      }),
    }),
  );

  const data = (await res.json()) as BuildPageResponse & {
    error?: string;
    aiError?: boolean;
  };
  if (!data.sections?.length) {
    throw new Error(data.error ?? "Build failed");
  }
  return data;
}

export function buildSiteKnowledgeForGuide(
  sections: SectionDocument[],
  products: ProductDocument[],
): string {
  return buildChatKnowledgeContext(sections, products);
}

export function buildTavusContextJson(input: {
  profile: VisitorProfile;
  research: CompanyResearchResult | null;
  featuredProductNames: string[];
  authorizedSiteContent: string;
  pageStatus: "setup" | "researching" | "building" | "ready";
  buildNote?: string | null;
  speakThisAloud: string;
  speakTrigger: number;
  speakMoment?: "setup" | "building" | "page_reveal";
  coachPrompt?: string;
  welcomeFlow?: {
    step: string;
    completed: Record<string, boolean>;
  };
}): string {
  const {
    profile,
    research,
    featuredProductNames,
    authorizedSiteContent,
    pageStatus,
    buildNote,
    speakThisAloud,
    speakTrigger,
    speakMoment = "setup",
    coachPrompt,
    welcomeFlow,
  } = input;
  const verified =
    research?.companyFound && research.insight?.researchStatus === "verified";
  const recommendations =
    research?.insight?.recommendations?.map((r) => ({
      product: r.product,
      code: r.productCode,
      why: r.why,
    })) ?? [];

  return JSON.stringify({
    pageStatus,
    buildNote: buildNote ?? undefined,
    speakThisAloud,
    speakTrigger,
    speakMoment,
    coachPrompt: coachPrompt ?? undefined,
    welcomeFlow: welcomeFlow ?? undefined,
    palInstruction:
      speakMoment === "page_reveal"
        ? "Homepage is open in the dock. The site delivers the page-reveal script once via conversation.echo — speak that script a single time (4-6 sentences): company context, how xLM may help (exploratory), featuredProducts/recommendations, invite scrolling the main page. After that, stay available: answer the visitor's spoken product questions from authorizedSiteContent (accurate, grounded). Do not repeat the personalization intro. Do not read JSON field names."
        : "When speakTrigger increases, say speakThisAloud aloud to the visitor in your next turn (2-4 sentences). Do not read JSON field names.",
    qaMode: pageStatus === "ready" || welcomeFlow?.step === "complete",
    visitor: {
      name: profile.name,
      company: profile.company,
      role: profile.role,
      interests: profile.interests,
      industry: profile.industry,
      lookingFor: profile.lookingFor,
      companyAbout: profile.companyAbout,
    },
    crmEnrichment: profile.crmSummary?.trim()
      ? { summary: profile.crmSummary.trim() }
      : undefined,
    companyResearch: research
      ? {
          status: verified ? "verified" : (research.insight?.researchStatus ?? "no_news"),
          companyFound: Boolean(research.companyFound),
          summary:
            research.insight?.opportunityMessage ??
            research.summary ??
            (verified
              ? ""
              : "Match xLM modules from role, interests, and public sector context."),
          recommendations,
        }
      : { status: "pending", summary: "Research not started yet." },
    featuredProducts: featuredProductNames,
    authorizedSiteContent,
    rules:
      pageStatus === "ready" || welcomeFlow?.step === "complete"
        ? [
            "Use ONLY authorizedSiteContent for product definitions. Codes: cIV, cIGA, cEMS, cTM, cPdM, cRPA.",
            "qaMode is on: answer spoken questions in the Tavus call about products, the personalized homepage, and featuredProducts.",
            "Ground answers in authorizedSiteContent; if unknown, say you do not have that detail and suggest a demo.",
            "Do not invent features, customers, or company announcements.",
            "Do not restart welcome onboarding.",
            "Never mention HubSpot, Apollo, CRM, or data vendors.",
          ]
        : [
            "Use ONLY authorizedSiteContent for product definitions. Codes: cIV (Continuous Intelligent Validation), cIGA (Continuous Intelligent GxP Auditor), cEMS (Environmental Monitoring System), cTM (Continuous Temperature Mapping — not training), cPdM, cRPA.",
            "Do not invent features, customers, or company announcements.",
            "Follow coachPrompt and welcomeFlow: track completed fields and prompt ONLY for the current step.",
            "Visitor may answer by speaking in the Tavus call (their speech is captured on the website), using the search-bar microphone, or typing. Steps: name → work email → role → interests. Confirm what you heard; if the UI did not advance, ask them to repeat clearly into the Tavus mic. Never mention HubSpot, Apollo, CRM, or data vendors.",
            "When crmEnrichment.summary is present, use it with visitor industry, companyAbout, role, and interests to recommend featuredProducts and xLM codes — exploratory tone only. Never mention HubSpot, Apollo, CRM, databases, or how data was looked up.",
          ],
  });
}