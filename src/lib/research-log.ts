import type { CompanyResearchResult } from "@/lib/company-research-types";

export function logCompanyResearchOutcome(input: {
  company: string;
  filteredUrls: string[];
  result: CompanyResearchResult;
  latencyMs?: number;
  fallbackReason?: string;
}): void {
  console.info("company-research", {
    company: input.company,
    filteredUrls: input.filteredUrls,
    confidence: input.result.confidence ?? null,
    companyFound: input.result.companyFound,
    reason: input.result.reason ?? null,
    latencyMs: input.latencyMs ?? null,
    fallbackReason: input.fallbackReason ?? null,
  });
}