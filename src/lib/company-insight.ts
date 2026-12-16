import type {
  CompanyInsightBlock,
  CompanyInsightCard,
  CompanyResearchResult,
  PersonalizedContent,
  ProductDocument,
  SectionLayoutPick,
  VisitorProfile,
} from "@/sanity/types";
import { isValidExternalUrl } from "@/lib/hero-content";
import {
  buildInsightSectionTitle,
  canonicalNewsUrl,
} from "@/lib/product-recommendation";

function productAnchorFor(rec: {
  href?: string;
  productId?: string;
}): string | undefined {
  if (rec.href?.startsWith("#")) return rec.href;
  if (rec.productId) return `#${rec.productId}`;
  return undefined;
}

function singleVerifiedContext(
  research: CompanyResearchResult,
): CompanyInsightBlock["verifiedContext"] {
  const insight = research.insight;
  const signal = research.signals?.[0];
  const internal = insight?.internalEvidence;

  const sourceUrl =
    (signal?.sourceUrl && isValidExternalUrl(signal.sourceUrl) ? signal.sourceUrl : "") ||
    (insight?.sourceUrl && isValidExternalUrl(insight.sourceUrl) ? insight.sourceUrl : "") ||
    (internal?.sourceUrl && isValidExternalUrl(internal.sourceUrl) ? internal.sourceUrl : "");

  if (!sourceUrl && !signal?.headline && !insight?.newsHeadline) {
    return null;
  }

  return {
    headline: signal?.headline ?? insight?.newsHeadline ?? "Recent public context",
    summary:
      internal?.newsSummary?.trim() ||
      insight?.newsSummary?.trim() ||
      insight?.observation?.trim() ||
      research.summary?.trim() ||
      "",
    sourceUrl: sourceUrl || "#",
    sourceTitle: signal?.sourceTitle ?? insight?.sourceTitle ?? internal?.sourceTitle ?? "Source",
    date: signal?.date ?? insight?.publishedDate ?? internal?.publishedDate,
    activityType: signal?.type ?? insight?.activityType,
  };
}

function buildProductCards(
  research: CompanyResearchResult,
  products: ProductDocument[],
): CompanyInsightCard[] {
  const insight = research.insight;
  if (!insight?.recommendations?.length) return [];

  const byId = new Map(products.map((p) => [p._id, p]));
  const seenProducts = new Set<string>();
  const cards: CompanyInsightCard[] = [];

  for (const rec of insight.recommendations) {
    const product = byId.get(rec.productId);
    if (!product || seenProducts.has(product._id)) continue;
    seenProducts.add(product._id);

    cards.push({
      productCode: rec.productCode ?? product.code ?? "",
      productName: rec.product,
      productDescription:
        rec.productDescription ??
        (product.shortValue ?? "").split(/\s+/).slice(0, 24).join(" "),
      why: rec.why,
      ctaLabel: rec.linkLabel,
      productAnchor: productAnchorFor(rec),
    });
  }

  return cards;
}

function withCompanyInsightVariant(layout: SectionLayoutPick[]): SectionLayoutPick[] {
  let hasInsights = false;
  const next = layout.map((item) => {
    if (item.kind !== "insights") return item;
    hasInsights = true;
    return { ...item, variant: "company-insight" };
  });
  return hasInsights ? next : layout;
}

export function injectCompanyInsight<
  T extends Pick<PersonalizedContent, "sections" | "sectionLayout" | "companyInsight">,
>(
  content: T,
  profile: VisitorProfile,
  research: CompanyResearchResult | null | undefined,
  products: ProductDocument[],
): T {
  const company = profile.company?.trim();
  const verified =
    research?.companyFound &&
    research.insight?.researchStatus === "verified";

  if (!company || !verified || !research) {
    content.companyInsight = null;
    return content;
  }

  const verifiedContext = singleVerifiedContext(research);
  const cards = buildProductCards(research, products);
  if (!verifiedContext && !cards.length) {
    content.companyInsight = null;
    return content;
  }

  const signalType =
    (research.insight?.activityType as import("@/lib/company-research-types").CompanySignalType) ??
    "other";

  const opportunity =
    research.insight?.opportunityMessage?.trim() ||
    research.insight?.implication?.trim() ||
    research.summary?.trim() ||
    "";

  content.companyInsight = {
    company,
    sectionTitle: buildInsightSectionTitle(signalType, profile.role),
    summary: opportunity,
    verifiedContext,
    cards,
  } satisfies CompanyInsightBlock;

  content.sectionLayout = withCompanyInsightVariant(content.sectionLayout);
  return content;
}

/** Dedupe helper for tests / pipelines */
export { canonicalNewsUrl };