import { generateObject } from "ai";
import {
  getModel,
  isAiConfigured,
  AI_KEY_MISSING,
  isRetriableComposeError,
  userFacingAiError,
} from "@/lib/ai";
import {
  buildContentLibrary,
  filterAtomsByProfile,
  summarizeAtomsForPrompt,
  type ContentLibrary,
} from "@/lib/content-library";
import {
  atomSelectionSchema,
  guardPlanCopy,
  finalizeProductPlan,
  normalizePagePlan,
  pagePlanSchema,
  personalizeGreetingWithProfile,
  type PagePlan,
} from "@/lib/page-plan";
import { buildVisitorContextForPrompt } from "@/lib/visitor-context";
import { buildJointVisitorGuidanceForPrompt } from "@/lib/visitor-priorities";
import { formatCompanyResearchForPrompt } from "@/lib/company-research-format";
import { buildPersonalizationContext } from "@/lib/personalization-context";
import type { CompanyInsightBlock, CompanyResearchResult } from "@/sanity/types";

function finalizeWithResearch(
  result: Omit<ComposerResult, "companyInsight" | "companyResearch">,
  profile: VisitorProfile,
  companyResearch: CompanyResearchResult | null | undefined,
  products: ProductDocument[],
): ComposerResult {
  return {
    ...(result as ComposerResult),
    companyInsight: null,
    companyResearch: companyResearch ?? null,
  };
}
import { formatVariantCatalogForPrompt } from "@/lib/section-registry";
import {
  buildRoleGuidanceForPrompt,
  formatAllRolesForPrompt,
  isPersonalizedRole,
} from "@/lib/roles";
import { applyThemeToLayout, getRoleTheme, orderKindsForRole } from "@/lib/role-themes";
import { materializePageFromPlan } from "@/lib/apply-page-plan";
import {
  getCachedPlan,
  profileCacheKey,
  setCachedPlan,
} from "@/lib/page-plan-cache";
import { formatProfile } from "@/lib/sanity-catalog";
import { resolvePersonalizedPage } from "@/lib/resolve-page";
import type {
  ProductDocument,
  SectionDocument,
  SiteSettings,
  VisitorProfile,
} from "@/sanity/types";

const COMPOSE_TIMEOUT_MS = 35_000;

function featuredIdsFromResearch(
  companyResearch?: CompanyResearchResult | null,
): string[] | undefined {
  const ids = companyResearch?.insight?.recommendations
    ?.map((r) => r.productId)
    .filter(Boolean);
  return ids?.length ? ids.slice(0, 2) : undefined;
}

const WRITING_RULES = `
Write like a senior B2B life-sciences marketer for xLM Continuous Intelligence.
Be specific and concrete. Address the visitor role's real pain points.
Banned words: revolutionize, unlock, seamless, cutting-edge, game-changer, synergy, leverage.
No emojis. No exclamation marks.
Headings max 10 words. Subheadings max 25 words.
Use the visitor company name at most twice in the full page plan when provided.
When BACKGROUND COMPANY CONTEXT is provided, use opportunityAngle only — never quote news headlines, dollar amounts, or press-release titles.
Match hero and products section language to visitor role and interests (e.g. IT: systems validation; monitoring interest: environmental modules).
For howItWorks: unique heading/subheading; step titles must match the visitor theme (compliance, validation, monitoring, or operations)—never reuse the generic Discover/Automate/Assure block unless atoms require it.
Reference the two featured products in the howItWorks subheading or middle step when possible.
When companyAbout or recentFocus is provided, tie hero and product emphasis to that visitor-supplied context without inventing facts.
Featured product IDs in context are authoritative for emphasis — align product section subheading with those modules.
Each section needs a unique subheading; do not repeat the same generic validation/monitoring sentence.
Never imply the visitor's company needs a product because of public news (research is background only).
Never put email addresses in page copy.
Locked atoms must appear verbatim when referenced in headings or subheadings.
`;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("compose_timeout")), ms);
    promise
      .then((v) => {
        clearTimeout(timer);
        resolve(v);
      })
      .catch((e) => {
        clearTimeout(timer);
        reject(e);
      });
  });
}

export type ComposerResult = {
  sections: SectionDocument[];
  sectionLayout: import("@/sanity/types").SectionLayoutPick[];
  sectionSurfaces?: Record<string, "light" | "tint">;
  products: ProductDocument[];
  productOrder: string[];
  featuredProducts: string[];
  productBlurbs: Record<string, string>;
  roiDefaultTabId: string | null;
  greeting: { headline: string; intro: string };
  plan?: PagePlan;
  atomIdsUsed?: string[];
  atomIdsSelected?: string[];
  cached?: boolean;
  aiError?: boolean;
  error?: string;
  companyInsight?: CompanyInsightBlock | null;
  companyResearch?: CompanyResearchResult | null;
};

export function fallbackCompose(
  profile: VisitorProfile,
  sections: SectionDocument[],
  products: ProductDocument[],
  error?: string,
): ComposerResult {
  const resolved = resolvePersonalizedPage(sections, products, profile);
  const { layout, surfaces } = applyThemeToLayout(
    resolved.sectionLayout,
    profile,
  );
  return {
    sections: resolved.sections,
    sectionLayout: layout,
    sectionSurfaces: surfaces,
    products: resolved.products,
    productOrder: resolved.productOrder,
    featuredProducts: resolved.featuredProducts,
    productBlurbs: resolved.productBlurbs,
    roiDefaultTabId: resolved.roiDefaultTabId,
    greeting: {
      headline: resolved.heroHeadline ?? "Validate faster. Audit smarter.",
      intro:
        resolved.heroIntro ??
        "Agentic AI for validation, monitoring and audits with human review where it matters.",
    },
    aiError: Boolean(error),
    error,
  };
}

function researchContextPrompt(
  profile: VisitorProfile,
  companyResearch: CompanyResearchResult | null | undefined,
  products: ProductDocument[],
): string {
  const ctx = buildPersonalizationContext(profile, companyResearch, products);
  return formatCompanyResearchForPrompt(companyResearch, ctx);
}

async function selectAtoms(
  library: ContentLibrary,
  profile: VisitorProfile,
  products: ProductDocument[],
  companyResearch?: CompanyResearchResult | null,
): Promise<string[]> {
  const pool = filterAtomsByProfile(library, profile);
  const catalog = summarizeAtomsForPrompt(
    { atoms: pool, byId: new Map(pool.map((a) => [a.id, a])) },
    96,
  );

  const { object } = await generateObject({
    model: getModel(),
    maxRetries: 0,
    schema: atomSelectionSchema,
    prompt: [
      "Step 1 — select content atom ids for this visitor.",
      "Pick ids that cover hero, products, proof, stats, ROI, FAQ, and CTA angles.",
      "Prefer role-tagged atoms. Include locked stats and product facts.",
      WRITING_RULES,
      formatAllRolesForPrompt(),
      buildRoleGuidanceForPrompt(profile),
      buildJointVisitorGuidanceForPrompt(profile),
      buildVisitorContextForPrompt(profile),
      researchContextPrompt(profile, companyResearch, products),
      `Profile:\n${formatProfile(profile)}`,
      `Atom catalog:\n${JSON.stringify(catalog)}`,
    ].join("\n"),
  });

  return object.atomIds.filter((id) => library.byId.has(id));
}

async function composePlan(
  library: ContentLibrary,
  profile: VisitorProfile,
  atomIds: string[],
  products: ProductDocument[],
  companyResearch?: CompanyResearchResult | null,
): Promise<PagePlan> {
  const atoms = atomIds
    .map((id) => library.byId.get(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const theme = getRoleTheme(profile);
  const sectionKinds = orderKindsForRole(
    [
      "hero",
      ...(theme?.sectionOrder ?? []),
      "cta",
    ] as import("@/sanity/types").SectionKind[],
    profile,
  );

  const { object } = await generateObject({
    model: getModel(),
    maxRetries: 0,
    schema: pagePlanSchema,
    prompt: [
      "Step 2 — compose a homepage plan using ONLY selected atom ids.",
      "Return 6–9 sections: hero first, cta last (no contact section).",
      "Variants must match SECTION_REGISTRY.",
      `Suggested section order for role: ${sectionKinds.join(", ")}`,
      WRITING_RULES,
      formatVariantCatalogForPrompt(),
      formatAllRolesForPrompt(),
      buildRoleGuidanceForPrompt(profile),
      buildJointVisitorGuidanceForPrompt(profile),
      buildVisitorContextForPrompt(profile),
      researchContextPrompt(profile, companyResearch, products),
      `Profile:\n${formatProfile(profile)}`,
      "productOrder must list every product _id once (all six modules).",
      "featuredProducts must be the first two ids in productOrder.",
      "productBlurbs: keyed by product _id, max 22 words, rephrase benefits only.",
      `Selected atoms:\n${JSON.stringify(atoms.map((a) => ({ id: a.id, type: a.type, text: a.text.slice(0, 160), locked: a.locked })))}`,
    ].join("\n"),
  });

  const libraryIds = new Set(library.atoms.map((a) => a.id));
  const normalized = normalizePagePlan(object, libraryIds);
  const guarded = guardPlanCopy(normalized, atoms);
  return guarded;
}

export async function composePageForVisitor(input: {
  profile: VisitorProfile;
  sections: SectionDocument[];
  products: ProductDocument[];
  settings?: SiteSettings | null;
  skipCache?: boolean;
  companyResearch?: CompanyResearchResult | null;
}): Promise<ComposerResult> {
  const { profile, sections, products, settings, companyResearch } = input;

  if (!isPersonalizedRole(profile.role)) {
    return finalizeWithResearch(
      fallbackCompose(profile, sections, products),
      profile,
      companyResearch,
      products,
    );
  }

  const library = buildContentLibrary({ sections, products, settings });
  const cacheKey = profileCacheKey(profile);

  const atomsFromIds = (ids: string[]) =>
    ids
      .map((id) => library.byId.get(id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const skipCache =
    input.skipCache || Boolean(companyResearch?.companyFound);
  const featuredOverride = featuredIdsFromResearch(companyResearch);

  if (!skipCache) {
    const cached = getCachedPlan(cacheKey);
    if (cached) {
      const greeting = personalizeGreetingWithProfile(
        cached.plan.greeting,
        profile,
        companyResearch,
      );
      const plan = finalizeProductPlan(
        { ...cached.plan, greeting },
        products,
        profile,
        atomsFromIds(cached.atomIds),
        featuredOverride,
      );
      const materialized = materializePageFromPlan({
        plan,
        catalog: sections,
        products,
        profile,
        library,
      });
      return finalizeWithResearch(
        {
          ...materialized,
          greeting,
          plan,
          sectionSurfaces: materialized.sectionSurfaces,
          atomIdsUsed: materialized.atomIdsUsed,
          atomIdsSelected: cached.atomIds,
          cached: true,
        },
        profile,
        companyResearch,
        products,
      );
    }
  }

  if (!isAiConfigured()) {
    return finalizeWithResearch(
      fallbackCompose(profile, sections, products, AI_KEY_MISSING),
      profile,
      companyResearch,
      products,
    );
  }

  try {
    const runCompose = () =>
      withTimeout(
        (async () => {
          const atomIds = await selectAtoms(
            library,
            profile,
            products,
            companyResearch,
          );
          const plan = await composePlan(
            library,
            profile,
            atomIds,
            products,
            companyResearch,
          );
          return { atomIds, plan };
        })(),
        COMPOSE_TIMEOUT_MS,
      );

    let composed;
    try {
      composed = await runCompose();
    } catch (firstErr) {
      if (!isRetriableComposeError(firstErr)) throw firstErr;
      console.warn("page composer retry after", firstErr);
      composed = await runCompose();
    }

    const greeting = personalizeGreetingWithProfile(
      composed.plan.greeting,
      profile,
      companyResearch,
    );
    const plan = finalizeProductPlan(
      { ...composed.plan, greeting },
      products,
      profile,
      atomsFromIds(composed.atomIds),
      featuredOverride,
    );
    if (!companyResearch?.companyFound) {
      setCachedPlan(cacheKey, plan, composed.atomIds);
    }

    const materialized = materializePageFromPlan({
      plan,
      catalog: sections,
      products,
      profile,
      library,
    });

    return finalizeWithResearch(
      {
        ...materialized,
        greeting,
        plan,
        sectionSurfaces: materialized.sectionSurfaces,
        atomIdsUsed: materialized.atomIdsUsed,
        atomIdsSelected: composed.atomIds,
        cached: false,
      },
      profile,
      companyResearch,
      products,
    );
  } catch (err) {
    console.error("page composer failed", err);
    return finalizeWithResearch(
      fallbackCompose(profile, sections, products, userFacingAiError(err)),
      profile,
      companyResearch,
      products,
    );
  }
}