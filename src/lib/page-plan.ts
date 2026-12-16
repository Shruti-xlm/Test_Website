import { z } from "zod";
import { SECTION_REGISTRY } from "@/lib/section-registry";
import type { SectionKind } from "@/sanity/types";
import {
  allowedClaimsFromAtoms,
  sanitizeMarketingCopy,
  validateFreeText,
  type ContentAtom,
} from "@/lib/content-library";
import type { ProductDocument, VisitorProfile } from "@/sanity/types";
import {
  resolveProductOrder,
  defaultProductBlurbs,
} from "@/lib/role-products";
import { mergeProfileProductBlurbs } from "@/lib/profile-product-copy";

const PLAN_KINDS = [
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

export const sectionPlanSchema = z.object({
  kind: z.enum(PLAN_KINDS),
  variant: z.string(),
  atomIds: z.array(z.string()),
  heading: z.string().max(120),
  subheading: z.string().max(400),
});

export const pagePlanSchema = z.object({
  sections: z.array(sectionPlanSchema).min(6).max(9),
  productOrder: z.array(z.string()),
  featuredProducts: z.array(z.string()).length(2).optional(),
  productBlurbs: z.record(z.string(), z.string()).optional(),
  greeting: z.object({
    headline: z.string(),
    intro: z.string(),
  }),
});

export const atomSelectionSchema = z.object({
  atomIds: z.array(z.string()).min(8).max(96),
});

export type SectionPlan = z.infer<typeof sectionPlanSchema>;
export type PagePlan = z.infer<typeof pagePlanSchema>;

export function clampWords(text: string, max: number): string {
  return sanitizeMarketingCopy(text)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .join(" ");
}

export function coercePlanVariant(kind: SectionKind, variant: string): string {
  const allowed = SECTION_REGISTRY[kind] as readonly string[];
  return allowed.includes(variant) ? variant : allowed[0];
}

export function normalizePagePlan(
  plan: PagePlan,
  libraryIds: Set<string>,
): PagePlan {
  const knownAtoms = new Set<string>();
  const sections = plan.sections
    .map((s) => ({
      ...s,
      kind: s.kind,
      variant: coercePlanVariant(s.kind, s.variant),
      heading: clampWords(s.heading, 10),
      subheading: clampWords(s.subheading, 25),
      atomIds: s.atomIds.filter((id) => {
        if (!libraryIds.has(id)) return false;
        knownAtoms.add(id);
        return true;
      }),
    }))
    .filter((s) => PLAN_KINDS.includes(s.kind as (typeof PLAN_KINDS)[number]));

  const hero = sections.find((s) => s.kind === "hero");
  const ctaSections = sections.filter((s) => s.kind === "cta");
  const middle = sections.filter((s) => s.kind !== "hero" && s.kind !== "cta");
  const cta = ctaSections[ctaSections.length - 1];

  if (!hero || !cta || sections.length < 6) {
    throw new Error("Invalid page plan shape");
  }

  const ordered = [hero, ...middle, cta];

  return {
    sections: ordered.slice(0, 9),
    productOrder: plan.productOrder,
    greeting: {
      headline: clampWords(plan.greeting.headline, 10),
      intro: clampWords(plan.greeting.intro, 25),
    },
  };
}

function normalizeCopyKey(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 72);
}

export function guardPlanCopy(
  plan: PagePlan,
  atoms: ContentAtom[],
): PagePlan {
  const selected = atoms.filter((a) =>
    plan.sections.some((s) => s.atomIds.includes(a.id)),
  );
  const allowed = allowedClaimsFromAtoms(selected);

  const greeting = {
    headline: validateFreeText(plan.greeting.headline, allowed)
      ? plan.greeting.headline
      : clampWords(plan.greeting.headline.replace(/\d+%?/g, ""), 10),
    intro: validateFreeText(plan.greeting.intro, allowed)
      ? plan.greeting.intro
      : clampWords(plan.greeting.intro.replace(/\d+%?/g, ""), 25),
  };

  const usedSubs = new Set<string>();
  const sections = plan.sections.map((s) => {
    let subheading = validateFreeText(s.subheading, allowed)
      ? s.subheading
      : clampWords(s.subheading.replace(/\d+%?/g, ""), 25);
    const key = normalizeCopyKey(subheading);
    if (key && usedSubs.has(key)) {
      subheading = clampWords(
        `${s.kind} focus: ${subheading.split(/\s+/).slice(-8).join(" ")}`,
        25,
      );
    } else if (key) {
      usedSubs.add(key);
    }
    return {
      ...s,
      heading: validateFreeText(s.heading, allowed)
        ? s.heading
        : clampWords(s.heading.replace(/\d+%?/g, ""), 10),
      subheading,
    };
  });

  return { ...plan, sections, greeting };
}

export function guardProductBlurbs(
  blurbs: Record<string, string> | undefined,
  order: string[],
  products: ProductDocument[],
  atoms: ContentAtom[],
): Record<string, string> {
  const productAtoms = atoms.filter((a) => a.type === "productFact");
  const allowed = allowedClaimsFromAtoms(productAtoms.length ? productAtoms : atoms);
  const byId = new Map(products.map((p) => [p._id, p]));
  const source = blurbs ?? {};
  const out: Record<string, string> = {};

  for (const id of order) {
    const product = byId.get(id);
    const fallback = clampWords(product?.shortValue ?? product?.name ?? "", 22);
    const candidate = clampWords(source[id] ?? fallback, 22);
    out[id] = validateFreeText(candidate, allowed) ? candidate : fallback;
  }

  return out;
}

export function finalizeProductPlan(
  plan: PagePlan,
  products: ProductDocument[],
  profile: VisitorProfile,
  atoms: ContentAtom[],
  featuredOverride?: string[],
): PagePlan {
  const productOrder = resolveProductOrder(profile, products, plan.productOrder);
  const featuredFromResearch =
    featuredOverride?.filter((id) => productOrder.includes(id)).slice(0, 2) ?? [];
  const featuredProducts =
    featuredFromResearch.length >= 1
      ? featuredFromResearch
      : productOrder.slice(0, 2);
  let productBlurbs = guardProductBlurbs(
    plan.productBlurbs ?? defaultProductBlurbs(products, productOrder),
    productOrder,
    products,
    atoms,
  );
  productBlurbs = mergeProfileProductBlurbs(
    productBlurbs,
    products,
    profile,
    featuredProducts,
  );

  return {
    ...plan,
    productOrder,
    featuredProducts,
    productBlurbs,
  };
}

export function personalizeGreetingWithCompany(
  greeting: PagePlan["greeting"],
  company?: string,
): PagePlan["greeting"] {
  const org = company?.trim();
  if (!org) return greeting;
  const used = (greeting.headline + greeting.intro).split(org).length - 1;
  if (used >= 2) return greeting;
  return {
    ...greeting,
    intro:
      used === 0
        ? `${greeting.intro} We shaped this view for ${org}.`.trim()
        : greeting.intro,
  };
}

export function personalizeGreetingWithProfile(
  greeting: PagePlan["greeting"],
  profile: import("@/sanity/types").VisitorProfile,
  companyResearch?: import("@/sanity/types").CompanyResearchResult | null,
): PagePlan["greeting"] {
  const name = profile.name?.trim();
  const company = profile.company?.trim();
  const about = profile.companyAbout?.trim();
  const focus = profile.recentFocus?.trim();

  let headline = greeting.headline;
  let intro = greeting.intro;

  if (company && focus) {
    intro = `${intro} For ${company}, as you work on ${focus}, here is how xLM fits.`.trim();
  } else if (company && about && !about.toLowerCase().startsWith("explore ")) {
    intro = `${intro} Built for ${company} — ${about}.`.trim();
  } else if (company) {
    intro = personalizeGreetingWithCompany(greeting, company).intro;
  }

  if (name) {
    const blob = (headline + intro).toLowerCase();
    if (!blob.includes(name.toLowerCase())) {
      intro = `${name}, ${intro}`.trim();
    }
  }

  return {
    headline: clampWords(headline, 12),
    intro: clampWords(intro, 38),
  };
}