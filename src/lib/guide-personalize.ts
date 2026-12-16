import type {
  BuildPageResponse,
  CompanyResearchResult,
  ProductDocument,
  SectionDocument,
  VisitorProfile,
} from "@/sanity/types";
import { buildPersonalizationSnapshot } from "@/lib/sync-personalization";
import { buildChatKnowledgeContext } from "@/lib/sanity-catalog";
import { isPeerVendorInsight } from "@/lib/company-research-display";

function clampWords(text: string, maxWords: number): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, maxWords)
    .join(" ");
}

/** Short script for Tavus PAL + on-screen “guide says” card after Tavily research. */
export function buildSpokenVisitorBrief(
  profile: VisitorProfile,
  research: CompanyResearchResult | null,
  featuredProductNames: string[],
): string {
  const name = profile.name?.trim() || "there";
  const company = profile.company?.trim() || "your company";
  const role = profile.role?.replace(/_/g, " ") ?? "your role";
  const featured =
    featuredProductNames.length >= 2
      ? `${featuredProductNames[0]} and ${featuredProductNames[1]}`
      : featuredProductNames[0] ?? "our modules on this page";

  if (!research) {
    return clampWords(
      `${name}, after you choose your role I'll check public information about ${company} and connect it to xLM modules on this site.`,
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
      "recent public activity in your sector";

    const rec = insight?.recommendations?.[0];
    const moduleHint = rec
      ? `${rec.productCode ?? ""} ${rec.product}`.trim()
      : featured;

    return clampWords(
      `${name}, from public sources it looks like ${company} has been in the news around ${theme}. ` +
        `On this site we surface ${moduleHint} and related xLM services that often align with that kind of work for someone in ${role}. ` +
        `The page behind you is updated — ask me what any module does.`,
      60,
    );
  }

  const noNews = insight?.researchStatus === "no_news" || !research.companyFound;
  if (noNews) {
    return clampWords(
      `${name}, I couldn't verify recent public news for ${company}, so I tailored the page from your ${role} role and interests instead. ` +
        `Featured here: ${featured}. Ask me to walk through cIV, cIGA, or anything on your page.`,
      50,
    );
  }

  return clampWords(
    `${name}, I've used your profile for ${company} to personalize this demo. Featured: ${featured}. What would you like to explore first?`,
    40,
  );
}

export async function fetchCompanyResearch(
  profile: VisitorProfile,
): Promise<CompanyResearchResult | null> {
  const company = profile.company?.trim();
  if (!company) return null;

  try {
    const res = await fetch("/api/company-research", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company,
        companyDomain: profile.companyDomain,
        role: profile.role,
        interests: profile.interests,
        visitorName: profile.name?.trim(),
      }),
    });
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

  const res = await fetch("/api/build-page", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      profile,
      companyResearch: snapshot.companyResearch,
    }),
  });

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
    palInstruction:
      "When speakTrigger increases, say speakThisAloud aloud to the visitor in your next turn (2-4 sentences). Do not read JSON field names.",
    visitor: {
      name: profile.name,
      company: profile.company,
      role: profile.role,
      interests: profile.interests,
      industry: profile.industry,
      lookingFor: profile.lookingFor,
    },
    companyResearch: research
      ? {
          status: verified ? "verified" : (research.insight?.researchStatus ?? "no_news"),
          companyFound: Boolean(research.companyFound),
          summary:
            research.insight?.opportunityMessage ??
            research.summary ??
            (verified ? "" : "Personalize from role and interests only."),
          recommendations,
        }
      : { status: "pending", summary: "Research not started yet." },
    featuredProducts: featuredProductNames,
    authorizedSiteContent,
    rules: [
      "Use ONLY authorizedSiteContent for product definitions (cIV, cIGA, cEMS, cPdM, cRPA, cTM).",
      "Do not invent features, customers, or company announcements.",
      "Visitor uses on-screen cards; remind them to finish cards if pageStatus is not ready.",
    ],
  });
}