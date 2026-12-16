import {
  roiTabKey,
  SECTION_ORDER,
  type PersonalizationPayload,
  type ProductDocument,
  type RoiTab,
  type SectionDocument,
  type SectionKind,
  type Taggable,
} from "@/sanity/types";
import { getRoleLabel, isPersonalizedRole } from "@/lib/roles";
import { complianceFocused } from "@/lib/visitor-priorities";
import { pickBestHowItWorksSection } from "@/lib/how-it-works";

export function scoreTags(
  item: Taggable,
  payload: PersonalizationPayload,
): number {
  let score = item.priority ?? 0;

  if (isPersonalizedRole(payload.role) && item.roles?.includes(payload.role)) {
    score += 3;
  }

  if (payload.interests?.length && item.interests?.length) {
    for (const interest of payload.interests) {
      if (item.interests.includes(interest)) {
        score += 2;
      }
    }
  }

  if (payload.industry && item.industries?.includes(payload.industry)) {
    score += 1;
  }

  const kind =
    "kind" in item && typeof item.kind === "string" ? item.kind : undefined;
  if (complianceFocused(payload) && kind) {
    if (kind === "faq" || kind === "roi") score += 2;
    if (kind === "testimonials") score -= 1;
  }

  return score;
}

function pickBest<T extends Taggable & { kind?: SectionKind }>(
  items: T[],
  payload: PersonalizationPayload,
): T | undefined {
  if (!items.length) return undefined;

  const ranked = [...items].sort((a, b) => {
    const diff = scoreTags(b, payload) - scoreTags(a, payload);
    if (diff !== 0) return diff;
    return (b.priority ?? 0) - (a.priority ?? 0);
  });

  const topScore = scoreTags(ranked[0], payload);
  if (topScore > 0) return ranked[0];

  return items.find((i) => i.isDefault) ?? ranked[0];
}

function pickContactDefault(candidates: SectionDocument[]): SectionDocument | undefined {
  return (
    candidates.find((s) => s.isDefault) ??
    candidates.find((s) => s._id.includes("contact-default")) ??
    candidates[0]
  );
}

export function pickBestSectionPerKind(
  sections: SectionDocument[],
  payload: PersonalizationPayload,
  options?: { featuredProductCodes?: string[] },
): SectionDocument[] {
  const result: SectionDocument[] = [];
  const featuredCodes = options?.featuredProductCodes ?? [];

  for (const kind of SECTION_ORDER) {
    const candidates = sections.filter((s) => s.kind === kind);
    if (!candidates.length) continue;

    let best: SectionDocument | undefined;
    if (kind === "contact") {
      best = pickContactDefault(candidates);
    } else if (kind === "howItWorks") {
      best = pickBestHowItWorksSection(candidates, payload, featuredCodes);
    } else {
      best = pickBest(candidates, payload);
    }

    if (best) result.push(best);
  }

  return result;
}

/** One homepage: fill every slot with role-best or default document (never empty). */
export function resolveSectionsForProfile(
  catalog: SectionDocument[],
  payload: PersonalizationPayload,
  options?: { featuredProductCodes?: string[] },
): SectionDocument[] {
  const effectivePayload = isPersonalizedRole(payload.role)
    ? payload
    : { ...payload, role: undefined };

  const picked = pickBestSectionPerKind(catalog, effectivePayload, options);
  const byKind = new Map(picked.map((s) => [s.kind, s]));
  const resolved: SectionDocument[] = [];

  for (const kind of SECTION_ORDER) {
    let section = byKind.get(kind);
    if (!section) {
      section =
        catalog.find((s) => s.kind === kind && s.isDefault) ??
        catalog.find((s) => s.kind === kind);
    }
    if (kind === "contact") {
      section =
        pickContactDefault(catalog.filter((s) => s.kind === "contact")) ?? section;
    }
    if (section) {
      resolved.push(mergeSectionWithDefault(section, catalog));
    }
  }

  return resolved;
}

/** Role variants may override copy while inheriting lists/media from default. */
function mergeSectionWithDefault(
  picked: SectionDocument,
  catalog: SectionDocument[],
): SectionDocument {
  if (picked.isDefault) return picked;

  const fallback =
    catalog.find((s) => s.kind === picked.kind && s.isDefault) ??
    catalog.find((s) => s.kind === picked.kind);

  if (!fallback) return picked;

  return {
    ...fallback,
    ...picked,
    testimonials: picked.testimonials?.length
      ? picked.testimonials
      : fallback.testimonials,
    articles: picked.articles?.length ? picked.articles : fallback.articles,
    logos: picked.logos?.length ? picked.logos : fallback.logos,
    stats: picked.stats?.length ? picked.stats : fallback.stats,
    steps: picked.steps?.length ? picked.steps : fallback.steps,
    faqs: picked.faqs?.length ? picked.faqs : fallback.faqs,
    roiTabs: picked.roiTabs?.length ? picked.roiTabs : fallback.roiTabs,
  };
}

export function sortProducts(
  products: ProductDocument[],
  payload: PersonalizationPayload,
): ProductDocument[] {
  return [...products].sort((a, b) => {
    const diff = scoreTags(b, payload) - scoreTags(a, payload);
    if (diff !== 0) return diff;
    return (a.code ?? "").localeCompare(b.code ?? "");
  });
}

export function pickRoiDefaultTab(
  tabs: RoiTab[] | undefined,
  payload: PersonalizationPayload,
): string | null {
  if (!tabs?.length) return null;

  const ranked = [...tabs].sort(
    (a, b) => scoreTags(b, payload) - scoreTags(a, payload),
  );

  const top = ranked[0];
  if (scoreTags(top, payload) > 0) {
    return roiTabKey(top) || null;
  }

  return roiTabKey(tabs[0]) || null;
}

export function buildGreeting(company?: string, role?: string): string {
  const org = company?.trim();
  const roleLabel = getRoleLabel(role);

  if (org && roleLabel) {
    return `Your xLM experience is tailored for ${org} — ${roleLabel} view.`;
  }
  if (org) {
    return `Your xLM Continuous Intelligence experience is tailored for ${org}.`;
  }
  if (roleLabel) {
    return `Showing the ${roleLabel} view of Continuous Intelligence.`;
  }
  return "Here's your personalized Continuous Intelligence overview.";
}

export function buildPersonalizedContent(
  sections: SectionDocument[],
  products: ProductDocument[],
  payload: PersonalizationPayload,
) {
  const effectivePayload = isPersonalizedRole(payload.role)
    ? payload
    : { ...payload, role: undefined };
  const picked = resolveSectionsForProfile(sections, effectivePayload);
  const sortedProducts = sortProducts(products, effectivePayload);
  const roiSection = picked.find((s) => s.kind === "roi");
  const roiDefaultTabId = pickRoiDefaultTab(roiSection?.roiTabs, effectivePayload);

  return {
    sections: picked,
    products: sortedProducts,
    roiDefaultTabId,
    greeting: buildGreeting(payload.company, payload.role),
  };
}