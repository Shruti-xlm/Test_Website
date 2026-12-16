export const RELEVANT_NEED_VALUES = [
  "validation",
  "environmental_monitoring",
  "temperature_mapping",
  "data_integrity",
  "predictive_maintenance",
  "process_automation",
] as const;

export type RelevantNeed = (typeof RELEVANT_NEED_VALUES)[number];

export const COMPANY_SIGNAL_TYPES = [
  "expansion",
  "product_launch",
  "regulatory",
  "funding",
  "partnership",
  "digital_transformation",
  "other",
] as const;

export type CompanySignalType = (typeof COMPANY_SIGNAL_TYPES)[number];

export interface CompanySignal {
  headline: string;
  type: CompanySignalType;
  date?: string;
  sourceUrl: string;
  sourceTitle: string;
}

export type CompanyResearchFailureReason =
  | "quota"
  | "timeout"
  | "error"
  | "search_unavailable"
  | "rate_limited"
  | "disabled";

export type ResearchConfidence = "high" | "medium" | "low";

export interface CompanyResearchBridge {
  signalIndex: number;
  product: string;
  why: string;
  ctaLabel: string;
}

export type CompanyInsightResearchStatus = "verified" | "no_news" | "unavailable";

export interface CompanyResearchInternalEvidence {
  newsHeadline: string;
  newsSummary: string;
  sourceUrl: string;
  sourceTitle: string;
  publishedDate?: string;
  verifiedFact: string;
}

export interface CompanyPersonalizationContext {
  companyName: string;
  industry?: string;
  roleLabel?: string;
  interests: string[];
  activityType?: CompanySignalType;
  opportunityMessage?: string;
  researchAvailable: boolean;
  recommendedProductIds: string[];
  internalEvidence?: CompanyResearchInternalEvidence;
}

export interface CompanyInsightRecommendation {
  product: string;
  productId: string;
  productCode?: string;
  productDescription?: string;
  why: string;
  linkLabel: string;
  href: string;
}

export interface CompanyInsightPayload {
  /** Visitor-safe opportunity framing (not a news headline). */
  opportunityMessage: string;
  /** @deprecated use opportunityMessage */
  observation: string;
  /** @deprecated use opportunityMessage */
  implication: string;
  newsHeadline: string;
  newsSummary: string;
  publishedDate?: string;
  sourcePublisher?: string;
  sourceUrl: string;
  sourceTitle: string;
  activityType?: CompanySignalType;
  researchStatus: CompanyInsightResearchStatus;
  internalEvidence?: CompanyResearchInternalEvidence;
  recommendations: CompanyInsightRecommendation[];
  followUp: string;
  formattedMarkdown: string;
}

export interface CompanyResearchResult {
  companyFound: boolean;
  summary: string;
  signals: CompanySignal[];
  relevantNeeds: RelevantNeed[];
  confidence?: ResearchConfidence;
  opener?: string;
  bridge?: CompanyResearchBridge[];
  followUpQuestion?: string;
  insight?: CompanyInsightPayload;
  /** Set when lookup failed or was skipped (e.g. Gemini 429). */
  reason?: CompanyResearchFailureReason;
}

export const NEED_TO_PRODUCT_CODE: Record<RelevantNeed, string> = {
  validation: "cIV",
  environmental_monitoring: "cEMS",
  temperature_mapping: "cTM",
  data_integrity: "cIGA",
  predictive_maintenance: "cPdM",
  process_automation: "cRPA",
};

export function needsToProductCodes(needs: RelevantNeed[]): string[] {
  return [...new Set(needs.map((n) => NEED_TO_PRODUCT_CODE[n]).filter(Boolean))];
}