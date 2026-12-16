import type { ProductDocument, VisitorProfile } from "@/sanity/types";
import { isPersonalizedRole, type VisitorRoleValue } from "@/lib/roles";

const PRODUCT_SLUGS = [
  "product-civ",
  "product-ciga",
  "product-cems",
  "product-ctm",
  "product-cpdm",
  "product-crpa",
] as const;

type ProductSlug = (typeof PRODUCT_SLUGS)[number];

const ROLE_PRODUCT_PRIORITY: Record<
  VisitorRoleValue,
  readonly ProductSlug[]
> = {
  validation_eng: [
    "product-civ",
    "product-ciga",
    "product-cems",
    "product-ctm",
    "product-crpa",
    "product-cpdm",
  ],
  quality: [
    "product-ciga",
    "product-civ",
    "product-cems",
    "product-ctm",
    "product-crpa",
    "product-cpdm",
  ],
  it: [
    "product-civ",
    "product-ciga",
    "product-crpa",
    "product-cems",
    "product-ctm",
    "product-cpdm",
  ],
  lab_qc: [
    "product-cems",
    "product-ctm",
    "product-civ",
    "product-ciga",
    "product-cpdm",
    "product-crpa",
  ],
  manufacturing: [
    "product-cpdm",
    "product-crpa",
    "product-civ",
    "product-ciga",
    "product-cems",
    "product-ctm",
  ],
  exec: [
    "product-civ",
    "product-cpdm",
    "product-ciga",
    "product-cems",
    "product-ctm",
    "product-crpa",
  ],
};

const INTEREST_PRODUCT_SLUG: Record<string, ProductSlug> = {
  validation: "product-civ",
  monitoring: "product-cems",
  compliance: "product-ciga",
  cost: "product-cpdm",
};

function productBySlug(
  products: ProductDocument[],
  slug: ProductSlug,
): ProductDocument | undefined {
  return products.find((p) => p._id === slug);
}

function pickProductsForEngagement(
  profile: Partial<VisitorProfile>,
  products: ProductDocument[],
): ProductDocument[] {
  const picked: ProductDocument[] = [];
  const seen = new Set<string>();

  const add = (slug: ProductSlug) => {
    const p = productBySlug(products, slug);
    if (p && !seen.has(p._id)) {
      seen.add(p._id);
      picked.push(p);
    }
  };

  for (const interest of profile.interests ?? []) {
    const slug = INTEREST_PRODUCT_SLUG[interest];
    if (slug) add(slug);
    if (picked.length >= 2) return picked;
  }

  if (profile.role && isPersonalizedRole(profile.role)) {
    for (const slug of ROLE_PRODUCT_PRIORITY[profile.role]) {
      add(slug);
      if (picked.length >= 2) return picked;
    }
  }

  for (const slug of PRODUCT_SLUGS) {
    add(slug);
    if (picked.length >= 2) break;
  }

  return picked;
}

function productPitch(p: ProductDocument): string {
  const name = p.name ?? p.code ?? "an xLM solution";
  const line = p.shortValue?.trim();
  return line ? `${name} — ${line}` : name;
}

/** Progressive bot copy while `/api/company-research` runs (Sanity-backed product names). */
export function buildResearchEngagementSchedule(
  company: string,
  profile: Partial<VisitorProfile>,
  products: ProductDocument[],
): { delayMs: number; text: string }[] {
  const [first, second] = pickProductsForEngagement(profile, products);
  const messages: { delayMs: number; text: string }[] = [
    {
      delayMs: 0,
      text: `Thanks! I'm looking into publicly available information about ${company} to understand your business better.`,
    },
  ];

  if (first) {
    messages.push({
      delayMs: 2_800,
      text: `While I explore that, you might find our ${productPitch(first)} interesting.`,
    });
  }

  if (second) {
    messages.push({
      delayMs: 6_200,
      text: `XLM also offers ${productPitch(second)}. I'll see which resources fit your role once research finishes.`,
    });
  } else if (first) {
    messages.push({
      delayMs: 6_200,
      text: "I'll recommend relevant validation and monitoring resources once research finishes.",
    });
  }

  return messages;
}