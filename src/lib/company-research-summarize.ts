import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import type { ProductDocument } from "@/sanity/types";
import type { VisitorProfile } from "@/sanity/types";
import { getRoleLabel } from "@/lib/roles";
import {
  COMPANY_SIGNAL_TYPES,
  RELEVANT_NEED_VALUES,
  type ResearchConfidence,
} from "@/lib/company-research-types";
import { researchModelId } from "@/lib/company-research-shared";
import type { CompanyNewsHit } from "@/lib/search/tavily";
import { sanitizeMarketingCopy } from "@/lib/content-library";

const BANNED =
  /\b(revolutionize|unlock|seamless|cutting-edge|game-?changer|synergy|leverage|as an ai)\b/i;

const signalSchema = z.object({
  headline: z.string().max(200),
  type: z.enum(COMPANY_SIGNAL_TYPES),
  date: z.string().optional(),
  sourceUrl: z.string().url(),
  sourceTitle: z.string().max(200),
});

const bridgeSchema = z.object({
  signalIndex: z.number().int().min(0).max(1),
  product: z.string().max(80),
  why: z.string().max(200),
  ctaLabel: z.string().max(40),
});

export const enrichedResearchSchema = z.object({
  companyFound: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
  opener: z.string().max(180),
  signals: z.array(signalSchema).max(2),
  bridge: z.array(bridgeSchema).max(2),
  followUpQuestion: z.string().max(120),
  relevantNeeds: z.array(z.enum(RELEVANT_NEED_VALUES)).max(3),
});

export type EnrichedResearchObject = z.infer<typeof enrichedResearchSchema>;

function researchModel() {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) throw new Error("AI key missing");
  return createGoogleGenerativeAI({ apiKey })(researchModelId());
}

function productAtomsForPrompt(products: ProductDocument[]) {
  return products
    .filter((p) => p.name)
    .map((p) => ({
      name: p.name,
      code: p.code ?? "",
      benefit: (p.shortValue ?? "").slice(0, 120),
    }));
}

const FEW_SHOT = `
GOOD opener: "Congrats on Pfizer's new gene-therapy suite in North Carolina — public filings point to added validation scope."
BAD opener: "We are thrilled to partner with your world-class team on a seamless digital journey."

GOOD why: "cIV helps orchestrate IQ/OQ/PQ evidence when new suites come online."
BAD why: "Our revolutionary platform will unlock transformative synergy."
`.trim();

export async function summarizeCompanyNewsWithGemini(input: {
  company: string;
  domain: string | null;
  hits: CompanyNewsHit[];
  products: ProductDocument[];
  profile?: Pick<VisitorProfile, "role" | "interests">;
}): Promise<EnrichedResearchObject> {
  const payload = input.hits.map((h) => ({
    title: h.title,
    url: h.url,
    content: h.content,
    publishedDate: h.publishedDate,
    source: h.source,
  }));

  const allowedList = input.hits.map((h) => h.url).join("\n");
  const roleLabel = getRoleLabel(input.profile?.role);
  const interests = input.profile?.interests?.join(", ") ?? "";

  const { object } = await generateObject({
    model: researchModel(),
    maxRetries: 0,
    temperature: 0.2,
    schema: enrichedResearchSchema,
    prompt: [
      "You structure public company news for an xLM GxP software site.",
      FEW_SHOT,
      "",
      "Tone: warm, consultative, specific; no hype; never say 'As an AI'.",
      "Never claim to know internal plans — use 'you may be…' not 'you are…'.",
      "No numbers unless they appear in the source content for that signal.",
      "Banned tone words: revolutionize, unlock, seamless, cutting-edge, game-changer, synergy, leverage.",
      "",
      "Rules:",
      "- Use ONLY provided search results. Every signal sourceUrl must be an ALLOWED URL.",
      "- Restate headlines from sources (max 18 words). Max 2 signals.",
      "- bridge.product MUST be exactly one of the PRODUCT ATOMS names.",
      "- bridge.why must use only that product's approved benefit line.",
      "- If nothing relevant: companyFound false, confidence low, opener explaining you'll tailor by role instead, empty signals and bridge.",
      "- If confidence is low or no signals: empty bridge.",
      "",
      `Company: ${input.company}`,
      input.domain ? `Domain hint: ${input.domain}` : "",
      roleLabel ? `Visitor role: ${roleLabel}` : "",
      interests ? `Visitor interests: ${interests}` : "",
      "",
      `PRODUCT ATOMS:\n${JSON.stringify(productAtomsForPrompt(input.products))}`,
      "",
      `ALLOWED URLS:\n${allowedList}`,
      "",
      `Search results:\n${JSON.stringify(payload)}`,
    ].join("\n"),
  });

  return {
    ...object,
    opener: sanitizeMarketingCopy(object.opener).replace(BANNED, ""),
    followUpQuestion: sanitizeMarketingCopy(object.followUpQuestion).slice(0, 120),
    bridge: object.bridge.map((b) => ({
      ...b,
      why: sanitizeMarketingCopy(b.why).slice(0, 200),
    })),
  };
}

export function finalizeLowConfidenceOpener(
  company: string,
  obj: EnrichedResearchObject,
): string {
  if (
    obj.confidence === "low" ||
    !obj.signals.length ||
    !obj.companyFound
  ) {
    return `I couldn't find recent public news on ${company}, so I've tailored things to your role instead.`;
  }
  return obj.opener;
}

export function confidenceFromObject(
  obj: EnrichedResearchObject,
  signalCount: number,
): ResearchConfidence {
  if (!obj.companyFound || signalCount === 0) return "low";
  return obj.confidence;
}