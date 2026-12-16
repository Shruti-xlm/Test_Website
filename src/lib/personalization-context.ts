import type {
  CompanyInsightPayload,
  CompanyPersonalizationContext,
  CompanyResearchResult,
  ProductDocument,
  VisitorProfile,
} from "@/sanity/types";
import { getRoleLabel, isPersonalizedRole } from "@/lib/roles";
import { validateProductRecommendations } from "@/lib/validate-personalization-content";
import { isValidationIndustryPeer } from "@/lib/company-research-display";

const PHARMA_HINT = /pharma|biotech|biologic|novartis|pfizer|merck|roche|sanofi|astra/i;

function inferIndustry(profile: VisitorProfile, insight?: CompanyInsightPayload | null): string | undefined {
  if (profile.industry?.trim()) return profile.industry.trim();
  const company = profile.company?.trim() ?? "";
  if (PHARMA_HINT.test(company)) return "Pharmaceutical";
  if (insight?.activityType === "expansion" || insight?.activityType === "product_launch") {
    if (PHARMA_HINT.test(insight.internalEvidence?.verifiedFact ?? "")) return "Pharmaceutical";
  }
  return undefined;
}

export function buildPersonalizationContext(
  profile: VisitorProfile,
  research: CompanyResearchResult | null | undefined,
  products: ProductDocument[],
): CompanyPersonalizationContext | null {
  if (!profile.company?.trim() && !isPersonalizedRole(profile.role)) {
    return null;
  }

  const insight = research?.insight;
  const industry = inferIndustry(profile, insight);
  const roleLabel =
    profile.role && isPersonalizedRole(profile.role) ? getRoleLabel(profile.role) : undefined;

  let recommendations = insight?.recommendations ?? [];
  if (recommendations.length) {
    recommendations = validateProductRecommendations(recommendations, products);
  }

  return {
    companyName: profile.company?.trim() || "",
    industry,
    roleLabel,
    interests: profile.interests ?? [],
    activityType: insight?.activityType,
    opportunityMessage:
      insight?.researchStatus === "verified" ? insight.opportunityMessage?.trim() : undefined,
    researchAvailable: insight?.researchStatus === "verified",
    recommendedProductIds: recommendations.map((r) => r.productId).filter(Boolean),
    internalEvidence:
      insight?.internalEvidence && insight.researchStatus === "verified"
        ? insight.internalEvidence
        : undefined,
  };
}

export function personalizationContextForPrompt(
  ctx: CompanyPersonalizationContext | null,
): string {
  if (!ctx) {
    return "No company background context. Personalize from role and interests only. Do not invent company facts.";
  }
  const peer =
    ctx.companyName && isValidationIndustryPeer(ctx.companyName);
  return [
    peer
      ? "VISITOR COMPANY IS A VALIDATION / QUALITY TECHNOLOGY PEER (not a manufacturer buying validation for the first time). Do not invent operational problems or purchase intent."
      : null,
    "BACKGROUND COMPANY CONTEXT (for relevance only — do NOT quote news headlines or investment amounts on the page):",
    JSON.stringify(
      {
        companyName: ctx.companyName || "(not provided)",
        industry: ctx.industry,
        activityType: ctx.activityType,
        opportunityAngle: ctx.opportunityMessage,
        interests: ctx.interests,
        roleLabel: ctx.roleLabel,
        suggestedProductIds: ctx.recommendedProductIds,
      },
      null,
      2,
    ),
    "Rules: Never state that the company announced X. Frame visitor copy as exploratory (may explore, designed to support).",
    "Never say the named company needs, requires, uses, or will adopt a product. Research supports relevance only.",
  ]
    .filter((line): line is string => Boolean(line))
    .join("\n");
}