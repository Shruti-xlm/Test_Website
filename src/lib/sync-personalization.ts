import type {
  CompanyResearchResult,
  ProductDocument,
  VisitorProfile,
} from "@/sanity/types";
import { featuredProductIdsFromBridge } from "@/lib/bridge-products";
import { needsToProductCodes } from "@/lib/company-research-types";
import type { RelevantNeed } from "@/lib/company-research-types";
import { refreshInsightForProfile } from "@/lib/product-recommendation";
import { reconcileCompanyResearch } from "@/lib/company-research-display";

export type PersonalizationSnapshot = {
  companyResearch: CompanyResearchResult | null;
  featuredProducts: string[];
  productOrder: string[];
  enrichedProfile: VisitorProfile;
};

/** Single snapshot after role + interests are known — used by build API and chat. */
export function buildPersonalizationSnapshot(
  profile: VisitorProfile,
  companyResearch: CompanyResearchResult | null | undefined,
  products: ProductDocument[],
  baseProductOrder: string[],
): PersonalizationSnapshot {
  let research = companyResearch ?? null;

  if (research?.insight?.researchStatus === "verified") {
    research = refreshInsightForProfile(research, products, profile);
  }

  if (research) {
    research = reconcileCompanyResearch(research, {
      company: profile.company?.trim(),
      profile,
    });
  }

  const enrichedProfile: VisitorProfile = {
    ...profile,
    suggestedModules: needsToProductCodes(
      (research?.relevantNeeds ?? []) as RelevantNeed[],
    ),
    recentFocus:
      profile.recentFocus?.trim() ||
      profile.lookingFor?.trim() ||
      profile.recentFocus,
  };

  const bridged = featuredProductIdsFromBridge(
    research,
    products,
    baseProductOrder.length ? baseProductOrder : products.map((p) => p._id),
  );

  return {
    companyResearch: research,
    featuredProducts: bridged.featuredProducts,
    productOrder: bridged.productOrder,
    enrichedProfile,
  };
}

export function featuredProductLabels(
  featuredIds: string[],
  products: ProductDocument[],
): string[] {
  return featuredIds
    .map((id) => products.find((p) => p._id === id)?.name)
    .filter((n): n is string => Boolean(n));
}