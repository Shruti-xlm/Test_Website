import type { CompanyResearchResult } from "@/sanity/types";
import { personalizationContextForPrompt } from "@/lib/personalization-context";
import type { CompanyPersonalizationContext } from "@/sanity/types";

export function formatCompanyResearchForPrompt(
  research: CompanyResearchResult | null | undefined,
  ctx?: CompanyPersonalizationContext | null,
): string {
  if (ctx) {
    return personalizationContextForPrompt(ctx);
  }
  if (!research?.insight || research.insight.researchStatus !== "verified") {
    return "No verified company background context. Personalize from role and interests only. Do not invent company facts.";
  }
  return personalizationContextForPrompt({
    companyName: "",
    interests: [],
    researchAvailable: true,
    recommendedProductIds: research.insight.recommendations.map((r) => r.productId),
    opportunityMessage: research.insight.opportunityMessage,
    activityType: research.insight.activityType,
    internalEvidence: research.insight.internalEvidence,
  });
}