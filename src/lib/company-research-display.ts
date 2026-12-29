import type {
  CompanyInsightPayload,
  CompanyResearchResult,
  VisitorProfile,
} from "@/sanity/types";
import { publisherFromUrl } from "@/lib/hero-content";
import type { CompanyNewsHit } from "@/lib/search/tavily";

const NEWS_LIKE = /\b(announced|funding|investment|million|raised|financing|series [a-z])\b/i;
const PEER_VENDOR =
  /\b(valgenesis|mastercontrol|veeva|kneat|sparta systems|computershare|validation lifecycle|digital validation software|csv lifecycle)\b/i;

export function parseNewsDate(value?: string | null): Date | null {
  if (!value?.trim()) return null;
  const d = new Date(value.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isStalePublicNews(
  publishedDate?: string | null,
  now = new Date(),
  maxAgeDays = 365,
): boolean {
  const d = parseNewsDate(publishedDate);
  if (!d) return false;
  const ageMs = now.getTime() - d.getTime();
  return ageMs > maxAgeDays * 24 * 60 * 60 * 1000;
}

export function formatContextDate(publishedDate?: string | null): string | null {
  const d = parseNewsDate(publishedDate);
  if (!d) return publishedDate?.trim() || null;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function isValidationIndustryPeer(
  company: string,
  hits: CompanyNewsHit[] = [],
): boolean {
  const blob = [company, ...hits.map((h) => `${h.title} ${h.content}`)]
    .join(" ")
    .toLowerCase();
  if (PEER_VENDOR.test(blob)) return true;
  if (/\bvalidation\b/.test(company.toLowerCase()) && /\bsoftware|digital|saas\b/.test(blob)) {
    return true;
  }
  return false;
}

export function peerVendorOpportunityMessage(company: string): string {
  return `${company} operates in digital validation and regulated quality technology. Explore how xLM modules relate to lifecycle validation, GxP evidence, and monitoring themes in your sector — not as an assumption about your internal roadmap.`;
}

function looksLikeNewsHeadline(text: string): boolean {
  return NEWS_LIKE.test(text) || /\$\d/.test(text);
}

function noNewsMessage(company: string): string {
  return `We couldn't pull much fresh public detail for ${company}, so your page highlights xLM modules matched to your role and priorities — explore the featured products on your homepage.`;
}

export function sanitizeInsightForDisplay(
  insight: CompanyInsightPayload,
  company: string,
): CompanyInsightPayload {
  if (insight.researchStatus === "unavailable") return insight;

  if (insight.researchStatus === "no_news") {
    const safe = noNewsMessage(company);
    const body = insight.opportunityMessage?.trim();
    const useBody =
      body && body.length > 12 && !looksLikeNewsHeadline(body) ? body : safe;
    return {
      ...insight,
      observation: useBody,
      implication: "",
      opportunityMessage: useBody,
      newsHeadline: "",
      newsSummary: "",
      internalEvidence: undefined,
      sourceUrl: "",
      sourceTitle: "",
      publishedDate: undefined,
      recommendations: [],
    };
  }

  return insight;
}

export function applyHistoricalNewsContext(
  insight: CompanyInsightPayload,
  publishedDate?: string | null,
): CompanyInsightPayload {
  if (!isStalePublicNews(publishedDate)) return insight;
  const when = formatContextDate(publishedDate);
  const opportunity =
    insight.opportunityMessage?.trim() ||
    "Explore validation and quality capabilities that may align with your role — using older public context only as background.";
  const dated = when
    ? `Public context from ${when} (not recent activity): ${opportunity}`
    : `Older public context (not recent activity): ${opportunity}`;
  const observation = insight.internalEvidence?.verifiedFact?.trim();
  return {
    ...insight,
    researchStatus: "verified",
    opportunityMessage: dated.split(/\s+/).slice(0, 38).join(" "),
    implication: dated.split(/\s+/).slice(0, 38).join(" "),
    observation:
      observation && when
        ? `Archived public item (${when}): ${observation.split(/\s+/).slice(0, 28).join(" ")}`
        : insight.observation,
  };
}

export function reconcileCompanyResearch(
  research: CompanyResearchResult,
  input?: {
    company?: string;
    profile?: Pick<VisitorProfile, "role" | "interests">;
    hits?: CompanyNewsHit[];
  },
): CompanyResearchResult {
  const company = input?.company?.trim() || "";
  let insight = research.insight;
  if (!insight) return research;

  const peer =
    company && isValidationIndustryPeer(company, input?.hits ?? []);
  if (peer && company) {
    const opportunity = peerVendorOpportunityMessage(company);
    insight = {
      ...insight,
      opportunityMessage: opportunity,
      implication: opportunity,
      observation: opportunity,
      researchStatus: "verified",
      newsHeadline: "",
      newsSummary: "",
      internalEvidence: undefined,
      publishedDate: undefined,
      sourceUrl: "",
      sourceTitle: "",
    };
    return {
      ...research,
      companyFound: true,
      summary: opportunity,
      opener: opportunity,
      confidence: "medium",
      signals: [],
      bridge: [],
      reason: undefined,
      insight: {
        ...insight,
        activityType: "peer_vendor",
      },
    };
  }

  const published =
    insight.publishedDate ?? insight.internalEvidence?.publishedDate ?? research.signals[0]?.date;

  if (insight.researchStatus === "verified" && isStalePublicNews(published)) {
    insight = applyHistoricalNewsContext(insight, published);
  }

  if (
    research.confidence === "low" ||
    (!research.companyFound && insight.researchStatus === "verified")
  ) {
    const sanitized = sanitizeInsightForDisplay(
      { ...insight, researchStatus: "no_news" },
      company || "this company",
    );
    return {
      ...research,
      companyFound: false,
      signals: [],
      bridge: [],
      confidence: "low",
      summary: sanitized.opportunityMessage ?? "",
      opener: sanitized.opportunityMessage ?? "",
      insight: sanitized,
    };
  }

  if (insight.researchStatus === "no_news" && company) {
    return {
      ...research,
      companyFound: false,
      insight: sanitizeInsightForDisplay(insight, company),
    };
  }

  if (insight.researchStatus === "verified" && insight.internalEvidence?.sourceUrl) {
    const publisher =
      insight.sourcePublisher ||
      publisherFromUrl(insight.internalEvidence.sourceUrl);
    insight = {
      ...insight,
      sourcePublisher: publisher,
    };
  }

  return { ...research, insight };
}

export function chatInsightDisplayStatus(
  research: CompanyResearchResult,
): "verified" | "no_news" | "unavailable" {
  if (
    research.companyFound &&
    research.insight?.researchStatus === "verified" &&
    Boolean(research.insight.opportunityMessage?.trim())
  ) {
    return "verified";
  }
  if (research.insight?.researchStatus === "unavailable") {
    return "unavailable";
  }
  if (
    research.reason === "search_unavailable" ||
    research.reason === "timeout" ||
    research.reason === "error"
  ) {
    return "unavailable";
  }
  return "no_news";
}

export function isPeerVendorInsight(
  insight: CompanyInsightPayload | undefined,
): boolean {
  return insight?.activityType === "peer_vendor";
}