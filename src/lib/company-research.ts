import { client } from "@/sanity/client";
import { ALL_PRODUCTS_QUERY } from "@/sanity/queries";
import type { ProductDocument, VisitorProfile } from "@/sanity/types";
import {
  getCachedCompanyResearch,
  setCachedCompanyResearch,
} from "@/lib/company-research-cache";
import { runGeminiGroundedCompanyResearch } from "@/lib/company-research-gemini-grounded";
import {
  EMPTY_RESEARCH,
  researchProvider,
  SEARCH_UNAVAILABLE_RESEARCH,
} from "@/lib/company-research-shared";
import {
  runTavilyCompanyResearch,
  type TavilyResearchDebug,
} from "@/lib/company-research-tavily";
import type { CompanyResearchResult } from "@/lib/company-research-types";
import { isResearchEnabled } from "@/lib/research-flags";
import { logCompanyResearchOutcome } from "@/lib/research-log";

export {
  EMPTY_RESEARCH,
  QUOTA_RESEARCH,
  SEARCH_UNAVAILABLE_RESEARCH,
} from "@/lib/company-research-shared";

export type CompanyResearchDebugTrace = TavilyResearchDebug & {
  result: CompanyResearchResult;
  provider: string;
};

export async function runCompanyResearch(input: {
  company: string;
  companyDomain?: string | null;
  visitorName?: string;
  profileHints?: Pick<VisitorProfile, "role" | "interests">;
}): Promise<CompanyResearchResult> {
  const company = input.company.trim();
  const domain = input.companyDomain?.trim().toLowerCase() ?? null;

  if (!company || company.length < 2) {
    return EMPTY_RESEARCH;
  }

  if (!isResearchEnabled()) {
    const disabled = { ...EMPTY_RESEARCH, reason: "disabled" as const };
    setCachedCompanyResearch(company, domain, disabled);
    return disabled;
  }

  const cached = getCachedCompanyResearch(company, domain);
  if (cached) return cached;

  const provider = researchProvider();
  let result: CompanyResearchResult;
  let debug: TavilyResearchDebug | undefined;

  if (provider === "tavily") {
    const products =
      (await client.fetch<ProductDocument[]>(ALL_PRODUCTS_QUERY).catch(() => [])) ??
      [];
    const run = await runTavilyCompanyResearch({
      company,
      companyDomain: domain,
      products,
      profileHints: input.profileHints,
      visitorName: input.visitorName,
      withDebug: true,
    });
    result = run.result;
    debug = run.debug;
    logCompanyResearchOutcome({
      company,
      filteredUrls: debug?.filtered.map((f) => f.url) ?? [],
      result,
      latencyMs: debug?.latencyMs,
      fallbackReason: debug?.fallbackReason,
    });
  } else if (provider === "gemini") {
    result = await runGeminiGroundedCompanyResearch({
      company,
      companyDomain: domain,
    });
    setCachedCompanyResearch(company, domain, result);
    return result;
  } else {
    result = { ...SEARCH_UNAVAILABLE_RESEARCH };
  }

  setCachedCompanyResearch(company, domain, result);
  return result;
}

/** Dev-only pipeline trace (Tavily provider). */
export async function runCompanyResearchWithDebug(input: {
  company: string;
  companyDomain?: string | null;
  skipCache?: boolean;
  profileHints?: Pick<VisitorProfile, "role" | "interests">;
}): Promise<CompanyResearchDebugTrace> {
  const company = input.company.trim();
  const domain = input.companyDomain?.trim().toLowerCase() ?? null;
  const provider = researchProvider();

  if (!input.skipCache) {
    const cached = getCachedCompanyResearch(company, domain);
    if (cached) {
      return {
        provider,
        result: cached,
        rawTavily: [],
        filtered: [],
        finalSignals: cached.signals,
        confidence: cached.confidence,
      };
    }
  }

  if (provider !== "tavily") {
    const result = await runCompanyResearch({
      company,
      companyDomain: domain,
      profileHints: input.profileHints,
    });
    return {
      provider,
      result,
      rawTavily: [],
      filtered: [],
      finalSignals: result.signals,
      confidence: result.confidence,
    };
  }

  const products =
    (await client.fetch<ProductDocument[]>(ALL_PRODUCTS_QUERY).catch(() => [])) ?? [];
  const { result, debug } = await runTavilyCompanyResearch({
    company,
    companyDomain: domain,
    products,
    profileHints: input.profileHints,
    withDebug: true,
  });

  if (!input.skipCache) {
    setCachedCompanyResearch(company, domain, result);
  }

  return {
    provider,
    result,
    rawTavily: debug?.rawTavily ?? [],
    filtered: debug?.filtered ?? [],
    finalSignals: debug?.finalSignals ?? result.signals,
    confidence: debug?.confidence ?? result.confidence,
    latencyMs: debug?.latencyMs,
    fallbackReason: debug?.fallbackReason,
  };
}