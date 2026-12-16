/** @deprecated Legacy path when RESEARCH_PROVIDER=gemini (Google Search grounding). */
import { generateText, Output } from "ai";
import { createGoogleGenerativeAI, google } from "@ai-sdk/google";
import { z } from "zod";
import { isAiConfigured } from "@/lib/ai";
import { setCachedCompanyResearch } from "@/lib/company-research-cache";
import {
  COMPANY_SIGNAL_TYPES,
  type CompanyResearchResult,
  type CompanySignal,
  RELEVANT_NEED_VALUES,
} from "@/lib/company-research-types";
import {
  EMPTY_RESEARCH,
  normalizeResearchUrl,
  QUOTA_RESEARCH,
  researchModelId,
} from "@/lib/company-research-shared";

const RESEARCH_TIMEOUT_MS = 25_000;

const signalSchema = z.object({
  headline: z.string().max(200),
  type: z.enum(COMPANY_SIGNAL_TYPES),
  date: z.string().optional(),
  sourceUrl: z.string().url(),
  sourceTitle: z.string().max(200),
});

const researchSchema = z.object({
  companyFound: z.boolean(),
  summary: z.string().max(320),
  signals: z.array(signalSchema).max(3),
  relevantNeeds: z.array(z.enum(RELEVANT_NEED_VALUES)).max(3),
});

let geminiQuotaLogged = false;

function researchModel() {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) throw new Error("AI key missing");
  return createGoogleGenerativeAI({ apiKey })(researchModelId());
}

function isGeminiQuotaError(err: unknown): boolean {
  const parts: string[] = [];
  let status: number | undefined;
  const walk = (value: unknown, depth: number) => {
    if (depth > 4 || value == null) return;
    if (typeof value === "number" && value === 429) status = 429;
    if (typeof value === "string") parts.push(value);
    if (value instanceof Error) {
      parts.push(value.message);
      const rec = value as Error & { statusCode?: number; cause?: unknown };
      if (rec.statusCode === 429) status = 429;
      if (rec.cause) walk(rec.cause, depth + 1);
    }
  };
  walk(err, 0);
  const blob = parts.join(" ");
  return (
    status === 429 ||
    blob.includes("RESOURCE_EXHAUSTED") ||
    /\b429\b/.test(blob) ||
    /quota exceeded/i.test(blob)
  );
}

export async function runGeminiGroundedCompanyResearch(input: {
  company: string;
  companyDomain?: string | null;
}): Promise<CompanyResearchResult> {
  const company = input.company.trim();
  const domain = input.companyDomain?.trim().toLowerCase() ?? null;

  if (!isAiConfigured()) {
    const noAi = { ...EMPTY_RESEARCH, reason: "error" as const };
    setCachedCompanyResearch(company, domain, noAi);
    return noAi;
  }

  const domainHint = domain
    ? `Domain hint: ${domain}`
    : "No corporate email domain was provided.";

  const researchPromise = (async () => {
    const { output, sources, providerMetadata } = await generateText({
      model: researchModel(),
      maxRetries: 0,
      temperature: 0.2,
      tools: { google_search: google.tools.googleSearch({}) },
      output: Output.object({ schema: researchSchema }),
      prompt: [
        `Use Google Search for recent public news about: "${company}".`,
        domainHint,
      ].join("\n"),
    });

    const allowedUrls = new Set<string>();
    for (const source of sources ?? []) {
      if (source.sourceType === "url" && source.url) {
        allowedUrls.add(normalizeResearchUrl(source.url));
      }
    }
    const googleMeta = providerMetadata as {
      groundingMetadata?: {
        groundingChunks?: { web?: { uri?: string | null } }[];
      };
    };
    for (const chunk of googleMeta?.groundingMetadata?.groundingChunks ?? []) {
      const uri = chunk.web?.uri?.trim();
      if (uri) allowedUrls.add(normalizeResearchUrl(uri));
    }

    const signals: CompanySignal[] = output.signals
      .map((s) => ({
        ...s,
        sourceUrl: normalizeResearchUrl(s.sourceUrl),
        headline: s.headline.split(/\s+/).slice(0, 18).join(" "),
      }))
      .filter((s) => allowedUrls.has(s.sourceUrl));

    const summary = output.summary.split(/\s+/).slice(0, 40).join(" ");
    const result: CompanyResearchResult = {
      companyFound:
        output.companyFound && (signals.length > 0 || summary.length > 12),
      summary: output.companyFound ? summary : "",
      signals,
      relevantNeeds: output.relevantNeeds.slice(0, 3),
    };
    if (!result.companyFound) return result;
    return result;
  })();

  try {
    const result = await Promise.race([
      researchPromise,
      new Promise<CompanyResearchResult>((_, reject) =>
        setTimeout(() => reject(new Error("research_timeout")), RESEARCH_TIMEOUT_MS),
      ),
    ]);
    if (!result.companyFound) {
      setCachedCompanyResearch(company, domain, { ...EMPTY_RESEARCH });
      return { ...EMPTY_RESEARCH };
    }
    setCachedCompanyResearch(company, domain, result);
    return result;
  } catch (err) {
    if (isGeminiQuotaError(err)) {
      if (!geminiQuotaLogged) {
        geminiQuotaLogged = true;
        console.error("Gemini quota exceeded");
      }
      setCachedCompanyResearch(company, domain, QUOTA_RESEARCH);
      return QUOTA_RESEARCH;
    }
    const failure = {
      ...EMPTY_RESEARCH,
      reason:
        err instanceof Error && err.message === "research_timeout"
          ? ("timeout" as const)
          : ("error" as const),
    };
    setCachedCompanyResearch(company, domain, failure);
    return failure;
  }
}

// fix typo object -> output in gemini file