import type { CompanyResearchResult } from "@/lib/company-research-types";

export const EMPTY_RESEARCH: CompanyResearchResult = {
  companyFound: false,
  summary: "",
  signals: [],
  relevantNeeds: [],
};

export const SEARCH_UNAVAILABLE_RESEARCH: CompanyResearchResult = {
  companyFound: false,
  summary: "",
  signals: [],
  relevantNeeds: [],
  reason: "search_unavailable",
};

export const QUOTA_RESEARCH: CompanyResearchResult = {
  companyFound: false,
  summary: "",
  signals: [],
  relevantNeeds: [],
  reason: "quota",
};

export function researchProvider(): string {
  return (process.env.RESEARCH_PROVIDER ?? "tavily").trim().toLowerCase();
}

export function researchModelId(): string {
  return (
    process.env.RESEARCH_MODEL?.trim() ||
    process.env.AI_MODEL?.trim() ||
    "gemini-3.5-flash-lite"
  );
}

export function normalizeResearchUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return url.trim();
  }
}