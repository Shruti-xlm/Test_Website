import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import type { ProductDocument, VisitorProfile } from "@/sanity/types";
import type {
  CompanyInsightPayload,
  CompanyResearchInternalEvidence,
  CompanyResearchResult,
  CompanySignal,
  CompanySignalType,
  RelevantNeed,
} from "@/lib/company-research-types";
import { researchModelId } from "@/lib/company-research-shared";
import { sanitizeMarketingCopy } from "@/lib/content-library";
import type { CompanyNewsHit } from "@/lib/search/tavily";
import { isValidExternalUrl, publisherFromUrl } from "@/lib/hero-content";
import {
  assertNoVisitorNewsHeadline,
  validateOpportunityMessage,
  validateProductRecommendations,
} from "@/lib/validate-personalization-content";

const BANNED =
  /\b(revolutionize|unlock|seamless|cutting-edge|game-?changer|synergy|leverage|thrilled|excited)\b/i;

const SIGNAL_TYPE_PRIORITY: Record<CompanySignalType, number> = {
  expansion: 50,
  product_launch: 40,
  digital_transformation: 30,
  regulatory: 20,
  other: 10,
  partnership: 5,
  funding: 0,
};

import {
  buildRecommendationWhy,
  chooseProductsForSignal,
  scoreProductsForSignal,
  type ScoredProductPick,
} from "@/lib/product-recommendation";

export { chooseProductsForSignal, scoreProductsForSignal };

const recSchema = z.object({
  product: z.string(),
  why: z.string().max(120),
  linkLabel: z.string().max(40),
  href: z.string(),
});

const insightWriteSchema = z.object({
  observation: z.string().max(200),
  implication: z.string().max(160),
  recommendations: z.array(recSchema).min(0).max(3),
  followUp: z.string().max(100),
});

function classifyHit(hit: CompanyNewsHit): CompanySignalType {
  const blob = `${hit.title} ${hit.content}`.toLowerCase();
  if (/expansion|new facility|manufacturing site|plant|campus|buildout/.test(blob)) {
    return "expansion";
  }
  if (/launch|approval|fda|ema|authorized|approved|product/.test(blob)) {
    return "product_launch";
  }
  if (/digital|ai |automation|data platform|cloud/.test(blob)) {
    return "digital_transformation";
  }
  if (/quality|regulatory|inspection|compliance|warning/.test(blob)) {
    return "regulatory";
  }
  if (/partnership|collaborat|deal|acquisition|merger/.test(blob)) {
    return "partnership";
  }
  if (/funding|investment|raise|earnings/.test(blob)) {
    return "funding";
  }
  return "other";
}

export function pickPrimarySignal(
  hits: CompanyNewsHit[],
  company: string,
): { hit: CompanyNewsHit; type: CompanySignalType } | null {
  if (!hits.length) return null;

  const scored = hits.map((hit) => {
    const type = classifyHit(hit);
    let score = SIGNAL_TYPE_PRIORITY[type];
    const blob = `${hit.title} ${hit.content}`.toLowerCase();
    if (blob.includes(company.toLowerCase())) score += 5;
    return { hit, type, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0]!;
  if (best.type === "funding" || best.type === "partnership") {
    const alt = scored.find((s) => s.score >= 20 && s.type !== "funding" && s.type !== "partnership");
    if (alt) return { hit: alt.hit, type: alt.type };
  }
  return { hit: best.hit, type: best.type };
}

function summarizeHit(hit: CompanyNewsHit): string {
  const raw = (hit.content || hit.title).replace(/\s+/g, " ").trim();
  return raw.split(/\s+/).slice(0, 40).join(" ");
}

function mapRecommendation(
  p: ProductDocument,
  why: string,
): CompanyInsightPayload["recommendations"][number] {
  return {
    product: p.name,
    productId: p._id,
    productCode: p.code,
    productDescription: (p.shortValue ?? "").split(/\s+/).slice(0, 22).join(" "),
    why: why.split(/\s+/).slice(0, 18).join(" "),
    linkLabel: `Explore ${p.code ?? p.name}`,
    href: productHref(p),
  };
}

function internalEvidenceFromHit(hit: CompanyNewsHit): CompanyResearchInternalEvidence {
  const sourceUrl = isValidExternalUrl(hit.url) ? hit.url : "";
  const verifiedFact = `${hit.title}. ${summarizeHit(hit)}`.trim();
  return {
    newsHeadline: hit.title.trim(),
    newsSummary: summarizeHit(hit),
    sourceUrl,
    sourceTitle: hit.title.trim(),
    publishedDate: hit.publishedDate || undefined,
    verifiedFact,
  };
}

function defaultOpportunityForSignal(signalType: CompanySignalType): string {
  const map: Record<CompanySignalType, string> = {
    expansion:
      "Explore intelligent solutions that may support validation workflows, environmental monitoring, and quality operations across expanding manufacturing operations.",
    product_launch:
      "Explore validation documentation, quality governance, and evidence workflows that may support new product and system introductions.",
    digital_transformation:
      "Explore governance, automation, and validated digital workflows that may support modernization initiatives.",
    regulatory:
      "Explore audit-ready governance and validation capabilities that may strengthen quality and compliance visibility.",
    other:
      "Explore continuous validation and monitoring capabilities aligned with regulated operations.",
    partnership: "Explore validation and quality capabilities relevant to collaborative operations.",
    funding: "Explore scalable validation and operational monitoring capabilities.",
  };
  return map[signalType] ?? map.other;
}

function completeInsightPayload(
  base: Omit<
    CompanyInsightPayload,
    "formattedMarkdown" | "newsHeadline" | "newsSummary" | "researchStatus"
  > & {
    newsHeadline?: string;
    newsSummary?: string;
    researchStatus?: CompanyInsightPayload["researchStatus"];
  },
  visitorName: string,
): CompanyInsightPayload {
  const opportunityMessage =
    base.opportunityMessage ?? validateOpportunityMessage(base.implication || base.observation);

  const payload: CompanyInsightPayload = {
    opportunityMessage,
    observation: base.observation,
    implication: base.implication || opportunityMessage,
    newsHeadline: base.newsHeadline ?? base.internalEvidence?.newsHeadline ?? "",
    newsSummary: base.newsSummary ?? base.internalEvidence?.newsSummary ?? "",
    publishedDate: base.publishedDate ?? base.internalEvidence?.publishedDate,
    sourcePublisher: base.sourcePublisher,
    activityType: base.activityType,
    researchStatus: base.researchStatus ?? "verified",
    internalEvidence: base.internalEvidence,
    sourceUrl: base.sourceUrl ?? base.internalEvidence?.sourceUrl ?? "",
    sourceTitle: base.sourceTitle ?? base.internalEvidence?.sourceTitle ?? "",
    recommendations: base.recommendations,
    followUp: base.followUp,
    formattedMarkdown: "",
  };
  payload.formattedMarkdown = formatInsightMarkdown(visitorName, payload);
  return payload;
}

const PRODUCT_CODE_TO_NEED: Record<string, RelevantNeed> = {
  cIV: "validation",
  cEMS: "environmental_monitoring",
  cTM: "temperature_mapping",
  cIGA: "data_integrity",
  cPdM: "predictive_maintenance",
  cRPA: "process_automation",
};

function relevantNeedsFromProducts(
  products: ProductDocument[],
  recommendations: CompanyInsightPayload["recommendations"],
): RelevantNeed[] {
  const needs: RelevantNeed[] = [];
  for (const r of recommendations) {
    const p = products.find((x) => x._id === r.productId);
    const code = p?.code ?? "";
    const need = PRODUCT_CODE_TO_NEED[code];
    if (need && !needs.includes(need)) needs.push(need);
  }
  if (!needs.length) needs.push("validation", "environmental_monitoring");
  return needs.slice(0, 3);
}

function productHref(p: ProductDocument): string {
  return `#${p._id}`;
}

function observationGrounded(obs: string, source: string): boolean {
  const words = obs
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 4);
  const src = source.toLowerCase();
  const hits = words.filter((w) => src.includes(w));
  return hits.length >= 2;
}

function formatInsightMarkdown(
  name: string,
  payload: Omit<CompanyInsightPayload, "formattedMarkdown">,
): string {
  const recLines = payload.recommendations
    .map((r) => `• **${r.product}**: ${r.why} [${r.linkLabel}](${r.href})`)
    .join("\n");
  const opener = payload.opportunityMessage || payload.implication;
  return `${name}, ${opener}\n\nCapabilities on our site you may want to explore:\n${recLines}\n\n${payload.followUp}`;
}

function templateFallback(
  _company: string,
  name: string,
  hit: CompanyNewsHit,
  signalType: CompanySignalType,
  chosenProducts: ProductDocument[],
  scoredPicks?: ScoredProductPick[],
  profile?: Pick<VisitorProfile, "role" | "interests">,
): CompanyInsightPayload {
  const internal = internalEvidenceFromHit(hit);
  const opportunity =
    validateOpportunityMessage(defaultOpportunityForSignal(signalType)) ||
    defaultOpportunityForSignal(signalType);
  const picks =
    scoredPicks?.length ?
      scoredPicks
    : scoreProductsForSignal(signalType, chosenProducts, profile);
  const recommendations = validateProductRecommendations(
    picks.map((pick) =>
      mapRecommendation(
        pick.product,
        buildRecommendationWhy(pick, signalType, profile),
      ),
    ),
    chosenProducts,
  );
  return completeInsightPayload(
    {
      internalEvidence: internal,
      activityType: signalType,
      researchStatus: "verified",
      sourceUrl: internal.sourceUrl,
      sourceTitle: internal.sourceTitle,
      newsHeadline: internal.newsHeadline,
      newsSummary: internal.newsSummary,
      publishedDate: internal.publishedDate,
      sourcePublisher: internal.sourceUrl ? publisherFromUrl(internal.sourceUrl) : undefined,
      observation: internal.verifiedFact,
      implication: opportunity,
      opportunityMessage: opportunity,
      recommendations,
      followUp: "Want me to tailor your page around these capabilities?",
    },
    name,
  );
}

function mergeAiRecommendations(
  aiRecs: z.infer<typeof insightWriteSchema>["recommendations"],
  picks: ScoredProductPick[],
  signalType: CompanySignalType,
  profile?: Pick<VisitorProfile, "role" | "interests">,
  catalog?: ProductDocument[],
): CompanyInsightPayload["recommendations"] {
  const allowedIds = new Set(picks.map((p) => p.product._id));
  const byName = new Map(picks.map((p) => [p.product.name.toLowerCase(), p]));

  const fromAi: CompanyInsightPayload["recommendations"] = [];
  for (const r of aiRecs) {
    const pick =
      [...picks].find((p) => p.product.name === r.product) ??
      byName.get(r.product.toLowerCase());
    if (!pick) continue;
    fromAi.push(
      mapRecommendation(
        pick.product,
        sanitizeMarketingCopy(r.why) || buildRecommendationWhy(pick, signalType, profile),
      ),
    );
  }

  for (const pick of picks) {
    if (fromAi.some((r) => r.productId === pick.product._id)) continue;
    fromAi.push(
      mapRecommendation(
        pick.product,
        buildRecommendationWhy(pick, signalType, profile),
      ),
    );
  }

  return validateProductRecommendations(
    fromAi.filter((r) => allowedIds.has(r.productId)),
    catalog ?? picks.map((p) => p.product),
  );
}

export async function buildCompanyInsight(input: {
  company: string;
  visitorName?: string;
  hit: CompanyNewsHit;
  signalType: CompanySignalType;
  chosenProducts: ProductDocument[];
  scoredPicks?: ScoredProductPick[];
  profile?: Pick<VisitorProfile, "role" | "interests">;
}): Promise<CompanyInsightPayload> {
  const name = input.visitorName?.trim() || "there";
  const sourceText = `${input.hit.title} ${input.hit.content}`;
  const scoredPicks =
    input.scoredPicks?.length ?
      input.scoredPicks
    : scoreProductsForSignal(input.signalType, input.chosenProducts, input.profile);

  const productAtoms = scoredPicks.map(({ product: p }) => ({
    name: p.name,
    code: p.code,
    benefit: p.shortValue ?? "",
    href: productHref(p),
  }));

  if (!productAtoms.length) {
    return templateFallback(
      input.company,
      name,
      input.hit,
      input.signalType,
      input.chosenProducts,
      [],
      input.profile,
    );
  }

  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    return templateFallback(
      input.company,
      name,
      input.hit,
      input.signalType,
      input.chosenProducts,
      scoredPicks,
      input.profile,
    );
  }

  const model = createGoogleGenerativeAI({ apiKey })(researchModelId());

  const fewShot = `
GOOD: observation = internal verified fact from source only. implication = visitor opportunity text starting with "Explore..." — no dollar amounts, no headline quotes, never "Company announced".
BAD: Repeating the article title, investment amounts, or "Company needs our product".
`.trim();

  let object: z.infer<typeof insightWriteSchema>;
  try {
    const result = await generateObject({
      model,
      maxRetries: 0,
      temperature: 0.3,
      schema: insightWriteSchema,
      prompt: [
        fewShot,
        "Write ONLY from the source below. observation max 30 words (internal fact, may cite source). implication max 35 words: visitor-facing opportunity, start with Explore; no headlines, no $ amounts.",
        "implication must connect activity type to capabilities (validation, monitoring, audits) using may/might/explore — never claim the company needs or bought a product.",
        "Use 'usually means' / 'often brings' — never claim internal knowledge.",
        "recommendations: one row per PRODUCT ATOM (max 3). Each why must explain a different capability link—never copy the same sentence.",
        "why max 28 words; tie to signal type AND visitor role/interests when provided; use may/might; never state the company needs the product.",
        `Visitor role: ${input.profile?.role ?? "unknown"}`,
        `Visitor interests: ${(input.profile?.interests ?? []).join(", ") || "none"}`,
        `Company: ${input.company}`,
        `Signal type: ${input.signalType}`,
        `Source title: ${input.hit.title}`,
        `Source url: ${input.hit.url}`,
        `Source content: ${input.hit.content}`,
        `PRODUCT ATOMS: ${JSON.stringify(productAtoms)}`,
      ].join("\n"),
    });
    object = result.object;
  } catch {
    return templateFallback(
      input.company,
      name,
      input.hit,
      input.signalType,
      input.chosenProducts,
      scoredPicks,
      input.profile,
    );
  }

  const observation = sanitizeMarketingCopy(object.observation);
  const implication = sanitizeMarketingCopy(object.implication);
  if (BANNED.test(observation) || BANNED.test(implication)) {
    return templateFallback(
      input.company,
      name,
      input.hit,
      input.signalType,
      input.chosenProducts,
      scoredPicks,
      input.profile,
    );
  }

  const nums = observation.match(/\b\d[\d,.]*%?\b/g) ?? [];
  for (const n of nums) {
    if (!sourceText.includes(n.replace(/,/g, ""))) {
      return templateFallback(
        input.company,
        name,
        input.hit,
        input.signalType,
        input.chosenProducts,
        scoredPicks,
        input.profile,
      );
    }
  }

  if (!observationGrounded(observation, sourceText)) {
    return templateFallback(
      input.company,
      name,
      input.hit,
      input.signalType,
      input.chosenProducts,
      scoredPicks,
      input.profile,
    );
  }

  const recommendations = mergeAiRecommendations(
    object.recommendations,
    scoredPicks,
    input.signalType,
    input.profile,
    input.chosenProducts,
  );

  const internal = internalEvidenceFromHit(input.hit);
  let opportunity =
    validateOpportunityMessage(implication) ||
    validateOpportunityMessage(defaultOpportunityForSignal(input.signalType));
  if (!opportunity || !assertNoVisitorNewsHeadline(opportunity, input.hit.title)) {
    opportunity = defaultOpportunityForSignal(input.signalType);
  }
  return completeInsightPayload(
    {
      internalEvidence: internal,
      activityType: input.signalType,
      researchStatus: "verified",
      sourceUrl: internal.sourceUrl,
      sourceTitle: internal.sourceTitle,
      newsHeadline: internal.newsHeadline,
      newsSummary: internal.newsSummary,
      publishedDate: internal.publishedDate,
      sourcePublisher: internal.sourceUrl ? publisherFromUrl(internal.sourceUrl) : undefined,
      observation,
      implication: opportunity,
      opportunityMessage: opportunity,
      recommendations,
      followUp: sanitizeMarketingCopy(object.followUp).split(/\s+/).slice(0, 15).join(" "),
    },
    name,
  );
}

export function buildFallbackInsight(company: string, visitorName?: string): CompanyInsightPayload {
  const name = visitorName?.trim() || "there";
  const text = `We didn't find strong recent press about ${company} online, so we're matching xLM services from your role, interests, and public information about companies in your sector — not from assumed internal facts.`;
  return completeInsightPayload(
    {
      observation: text,
      implication: "",
      opportunityMessage: text,
      newsHeadline: "",
      newsSummary: "",
      sourceUrl: "",
      sourceTitle: "",
      researchStatus: "no_news",
      recommendations: [],
      followUp: "Ready to continue with a few questions?",
    },
    name,
  );
}

export function buildResearchUnavailableInsight(): CompanyInsightPayload {
  const text =
    "Public company lookup is temporarily unavailable, so we're tailoring xLM modules from your role and interests. We can still walk through which products on this page fit your team.";
  return completeInsightPayload(
    {
      observation: text,
      implication: "",
      opportunityMessage: text,
      newsHeadline: "",
      newsSummary: "",
      sourceUrl: "",
      sourceTitle: "",
      researchStatus: "unavailable",
      recommendations: [],
      followUp: "Continue with questions?",
    },
    "there",
  );
}

export function insightToResearchResult(
  insight: CompanyInsightPayload,
  signal: CompanySignal | null,
  confidence: "high" | "medium" | "low",
  products: ProductDocument[],
): CompanyResearchResult {
  const signals = signal ? [signal] : [];
  const relevantNeeds = relevantNeedsFromProducts(products, insight.recommendations);

  const verified =
    insight.researchStatus === "verified" && Boolean(signal && confidence !== "low");

  return {
    companyFound: verified,
    summary: insight.implication || insight.opportunityMessage,
    opener: insight.implication || insight.opportunityMessage,
    signals,
    relevantNeeds,
    confidence,
    followUpQuestion: insight.followUp,
    insight,
    bridge: insight.recommendations.map((r, i) => ({
      signalIndex: i,
      product: r.product,
      why: r.why,
      ctaLabel: r.linkLabel,
    })),
  };
}

export function hitToSignal(
  hit: CompanyNewsHit,
  type: CompanySignalType,
): CompanySignal {
  return {
    headline: hit.title.split(/\s+/).slice(0, 18).join(" "),
    type,
    date: hit.publishedDate || undefined,
    sourceUrl: hit.url,
    sourceTitle: hit.title,
  };
}