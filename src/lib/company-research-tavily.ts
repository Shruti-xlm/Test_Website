import type { ProductDocument, VisitorProfile } from "@/sanity/types";
import {
  type CompanyInsightPayload,
  type CompanyResearchResult,
  type CompanySignal,
} from "@/lib/company-research-types";
import {
  buildCompanyInsight,
  buildFallbackInsight,
  buildResearchUnavailableInsight,
  hitToSignal,
  insightToResearchResult,
  pickPrimarySignal,
} from "@/lib/insight-writer";
import {
  filterCompanyContextResults,
  filterCompanyNewsResults,
} from "@/lib/search/filter-company-news";
import {
  CompanyNewsSearchError,
  searchCompanyNews,
  searchCompanyProfile,
  type CompanyNewsHit,
} from "@/lib/search/tavily";
import {
  EMPTY_RESEARCH,
  normalizeResearchUrl,
  SEARCH_UNAVAILABLE_RESEARCH,
} from "@/lib/company-research-shared";
import {
  dedupeNewsHitsByUrl,
  scoreProductsForSignal,
} from "@/lib/product-recommendation";
import { reconcileCompanyResearch } from "@/lib/company-research-display";

const TOTAL_BUDGET_MS = 12_000;

function searchUnavailableFromTavily(err: CompanyNewsSearchError): boolean {
  return (
    err.code === "missing_key" ||
    err.code === "auth" ||
    err.code === "rate_limit" ||
    err.code === "timeout" ||
    err.code === "invalid_input"
  );
}

function finalizeResearch(
  result: CompanyResearchResult,
  company: string,
  profileHints: Pick<VisitorProfile, "role" | "interests"> | undefined,
  hits: CompanyNewsHit[],
): CompanyResearchResult {
  return reconcileCompanyResearch(result, {
    company,
    profile: profileHints,
    hits,
  }) as CompanyResearchResult;
}

function confidenceForInsight(
  primary: { hit: CompanyNewsHit; type: CompanySignal["type"] } | null,
  insight: CompanyInsightPayload,
): "high" | "medium" | "low" {
  if (!primary) return "low";
  if (insight.observation.toLowerCase().includes("couldn't find")) return "low";
  if (insight.formattedMarkdown.includes("recently announced:")) return "medium";
  return "high";
}

export type TavilyResearchDebug = {
  rawTavily: { title: string; url: string }[];
  filtered: { title: string; url: string }[];
  finalSignals: CompanySignal[];
  confidence?: string;
  latencyMs?: number;
  fallbackReason?: string;
};

export async function runTavilyCompanyResearch(input: {
  company: string;
  companyDomain?: string | null;
  products: ProductDocument[];
  profileHints?: Pick<VisitorProfile, "role" | "interests">;
  visitorName?: string;
  withDebug?: boolean;
}): Promise<{
  result: CompanyResearchResult;
  debug?: TavilyResearchDebug;
}> {
  const started = Date.now();
  const company = input.company.trim();
  const domain = input.companyDomain?.trim().toLowerCase() ?? null;

  const work = async (): Promise<{
    result: CompanyResearchResult;
    debug?: TavilyResearchDebug;
  }> => {
    let raw: CompanyNewsHit[] = [];
    let searchFailure: CompanyNewsSearchError["code"] | undefined;

    try {
      raw = await searchCompanyNews(company, domain);
    } catch (err) {
      if (err instanceof CompanyNewsSearchError && searchUnavailableFromTavily(err)) {
        searchFailure = err.code;
      } else {
        throw err;
      }
    }

    const debugBase: TavilyResearchDebug = {
      rawTavily: raw.map((h) => ({ title: h.title, url: h.url })),
      filtered: [],
      finalSignals: [],
      latencyMs: 0,
    };

    let filtered = dedupeNewsHitsByUrl(
      filterCompanyNewsResults(company, domain, raw),
    );

    if (!filtered.length) {
      try {
        const profileRaw = await searchCompanyProfile(company, domain);
        raw = [...raw, ...profileRaw];
        debugBase.rawTavily = raw.map((h) => ({ title: h.title, url: h.url }));
        const contextHits = dedupeNewsHitsByUrl(
          filterCompanyContextResults(company, domain, profileRaw),
        );
        if (contextHits.length) {
          filtered = contextHits;
          searchFailure = undefined;
        }
      } catch (err) {
        if (
          !searchFailure &&
          err instanceof CompanyNewsSearchError &&
          searchUnavailableFromTavily(err)
        ) {
          searchFailure = err.code;
        }
      }
    }

    debugBase.filtered = filtered.map((h) => ({ title: h.title, url: h.url }));
    const visitorName = input.visitorName?.trim() || undefined;

    if (!filtered.length && searchFailure) {
      const unavailableInsight = buildResearchUnavailableInsight();
      const result = finalizeResearch(
        {
          ...SEARCH_UNAVAILABLE_RESEARCH,
          reason: searchFailure === "timeout" ? "timeout" : "search_unavailable",
          insight: unavailableInsight,
          opener: unavailableInsight.observation,
          summary: unavailableInsight.observation,
        },
        company,
        input.profileHints,
        [],
      );
      return {
        result,
        debug: {
          ...debugBase,
          latencyMs: Date.now() - started,
          fallbackReason: searchFailure,
        },
      };
    }

    if (!filtered.length) {
      const insight = buildFallbackInsight(company, visitorName);
      const result: CompanyResearchResult = {
        ...EMPTY_RESEARCH,
        opener: insight.observation,
        summary: insight.observation,
        confidence: "low",
        followUpQuestion: insight.followUp,
        insight,
      };
      const reconciled = finalizeResearch(result, company, input.profileHints, filtered);
      return {
        result: reconciled,
        debug: input.withDebug
          ? { ...debugBase, confidence: "low", latencyMs: Date.now() - started }
          : undefined,
      };
    }

    const primary = pickPrimarySignal(filtered, company);

    if (!primary) {
      const insight = buildFallbackInsight(company, visitorName);
      const result: CompanyResearchResult = {
        ...EMPTY_RESEARCH,
        opener: insight.observation,
        summary: insight.observation,
        confidence: "low",
        followUpQuestion: insight.followUp,
        insight,
      };
      const reconciled = finalizeResearch(result, company, input.profileHints, filtered);
      return {
        result: reconciled,
        debug: input.withDebug
          ? { ...debugBase, confidence: "low", latencyMs: Date.now() - started }
          : undefined,
      };
    }

    const scoredPicks = scoreProductsForSignal(
      primary.type,
      input.products,
      input.profileHints,
    );
    const chosenProducts = scoredPicks.map((p) => p.product);

    const insight = await buildCompanyInsight({
      company,
      visitorName,
      hit: primary.hit,
      signalType: primary.type,
      chosenProducts,
      scoredPicks,
      profile: input.profileHints,
    });

    const signal = hitToSignal(primary.hit, primary.type);
    signal.sourceUrl = normalizeResearchUrl(signal.sourceUrl);
    debugBase.finalSignals = [signal];

    const confidence = confidenceForInsight(primary, insight);
    let result = insightToResearchResult(insight, signal, confidence, input.products);

    if (confidence === "low") {
      result.companyFound = false;
      result.bridge = [];
    }

    result = finalizeResearch(result, company, input.profileHints, filtered);

    debugBase.confidence = confidence;
    debugBase.latencyMs = Date.now() - started;

    return {
      result,
      debug: input.withDebug ? debugBase : undefined,
    };
  };

  try {
    return await Promise.race([
      work(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("research_timeout")), TOTAL_BUDGET_MS),
      ),
    ]);
  } catch {
    const unavailableInsight = buildResearchUnavailableInsight();
    const result = finalizeResearch(
      {
        ...SEARCH_UNAVAILABLE_RESEARCH,
        reason: "timeout",
        insight: unavailableInsight,
        opener: unavailableInsight.observation,
        summary: unavailableInsight.observation,
      },
      company,
      input.profileHints,
      [],
    );
    return {
      result,
      debug: {
        rawTavily: [],
        filtered: [],
        finalSignals: [],
        latencyMs: Date.now() - started,
        fallbackReason: "timeout",
      },
    };
  }
}