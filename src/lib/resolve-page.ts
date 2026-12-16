import type { SectionDocument, SectionKind, SectionLayoutPick, VisitorProfile } from "@/sanity/types";
import { isPersonalizedRole, type VisitorRoleValue } from "@/lib/roles";
import { coerceVariant, getDefaultVariant } from "@/lib/section-registry";
import { pickRoiDefaultTab, resolveSectionsForProfile } from "@/lib/scoring";
import { personalizationScoringPayload } from "@/lib/visitor-priorities";
import { applyHowItWorksPersonalization } from "@/lib/how-it-works";
import {
  buildProductPageMeta,
  orderProductsByIds,
  resolveProductOrder,
} from "@/lib/role-products";
import type { ProductDocument } from "@/sanity/types";

const NON_CONTACT_KINDS = [
  "hero",
  "products",
  "howItWorks",
  "roi",
  "stats",
  "testimonials",
  "insights",
  "faq",
  "cta",
] as const satisfies readonly SectionKind[];

/** Layout variants tuned per role (same CMS documents, different presentation). */
const ROLE_VARIANTS: Record<VisitorRoleValue, Partial<Record<SectionKind, string>>> = {
  quality: {
    hero: "split",
    faq: "twoColumn",
    cta: "card",
    testimonials: "grid",
    products: "products-featured",
  },
  validation_eng: {
    hero: "split",
    products: "products-featured",
    howItWorks: "timeline",
    faq: "twoColumn",
    insights: "featured",
  },
  it: {
    hero: "centered",
    products: "products-featured",
    roi: "tabs",
    howItWorks: "steps",
  },
  lab_qc: {
    hero: "split",
    products: "products-featured",
    stats: "strip",
    testimonials: "carousel",
  },
  manufacturing: {
    hero: "withStats",
    products: "products-featured",
    roi: "beforeAfterCards",
    stats: "cards",
  },
  exec: {
    hero: "withStats",
    roi: "beforeAfterCards",
    stats: "cards",
    cta: "band",
    insights: "featured",
    products: "products-featured",
  },
};

export function roleLayoutVariants(role?: string): Partial<Record<SectionKind, string>> {
  if (!isPersonalizedRole(role)) return {};
  return ROLE_VARIANTS[role] ?? {};
}

export function buildSectionLayout(
  sections: SectionDocument[],
  profile: VisitorProfile,
  variantOverrides?: Partial<Record<SectionKind, string>>,
): SectionLayoutPick[] {
  const roleVariants = roleLayoutVariants(profile.role);

  return sections.map((section) => {
    const kind = section.kind;
    const variant = coerceVariant(
      kind,
      variantOverrides?.[kind] ?? roleVariants[kind] ?? getDefaultVariant(kind),
    );
    return { id: section._id, kind, variant };
  });
}

export function resolvePersonalizedPage(
  catalogSections: SectionDocument[],
  products: ProductDocument[],
  profile: VisitorProfile,
  variantOverrides?: Partial<Record<SectionKind, string>>,
) {
  const scoringPayload = personalizationScoringPayload(profile);
  const effectiveProfile = isPersonalizedRole(profile.role)
    ? scoringPayload
    : { ...scoringPayload, role: undefined };

  const productOrder = resolveProductOrder(profile, products);
  const sortedProducts = orderProductsByIds(products, productOrder);
  const { featuredProducts, productBlurbs } = buildProductPageMeta(
    sortedProducts,
    productOrder,
    profile,
  );
  const featuredCodes = featuredProducts
    .map((id) => sortedProducts.find((p) => p._id === id)?.code)
    .filter((c): c is string => Boolean(c));

  let sections = resolveSectionsForProfile(catalogSections, effectiveProfile, {
    featuredProductCodes: featuredCodes,
  });
  sections = applyHowItWorksPersonalization(
    sections,
    profile,
    sortedProducts,
    featuredProducts,
    productBlurbs,
  );
  const roiSection = sections.find((s) => s.kind === "roi");
  const roiDefaultTabId = pickRoiDefaultTab(roiSection?.roiTabs, effectiveProfile);
  const sectionLayout = buildSectionLayout(sections, profile, variantOverrides);

  const hero = sections.find((s) => s.kind === "hero");

  return {
    sections,
    sectionLayout,
    products: sortedProducts,
    productOrder,
    featuredProducts,
    productBlurbs,
    roiDefaultTabId,
    heroHeadline: hero?.heading,
    heroIntro: hero?.subheading,
  };
}

export function parseAiVariantOverrides(
  items?: { kind: SectionKind; variant: string }[],
): Partial<Record<SectionKind, string>> {
  if (!items?.length) return {};
  const map: Partial<Record<SectionKind, string>> = {};
  for (const item of items) {
    if (item.kind === "contact") continue;
    if ((NON_CONTACT_KINDS as readonly string[]).includes(item.kind)) {
      map[item.kind] = coerceVariant(item.kind, item.variant);
    }
  }
  return map;
}