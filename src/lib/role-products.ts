import type { ProductDocument, VisitorProfile } from "@/sanity/types";
import {
  isPersonalizedRole,
  type VisitorRoleValue,
  type RoleSelectionValue,
} from "@/lib/roles";
import { clampWords } from "@/lib/page-plan";
import { complianceFocused, validationFocused } from "@/lib/visitor-priorities";
import { mergeProfileProductBlurbs } from "@/lib/profile-product-copy";

/** Sanity document ids — stable product slugs for plans and caches. */
export const PRODUCT_SLUGS = [
  "product-civ",
  "product-ciga",
  "product-cems",
  "product-ctm",
  "product-cpdm",
  "product-crpa",
] as const;

export type ProductSlug = (typeof PRODUCT_SLUGS)[number];

type RoleKey = VisitorRoleValue;

export const ROLE_PRODUCT_PRIORITY: Record<RoleKey, readonly ProductSlug[]> = {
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

function productIdMap(products: ProductDocument[]) {
  const byId = new Map(products.map((p) => [p._id, p]));
  const byCode = new Map(
    products
      .filter((p) => p.code)
      .map((p) => [p.code!.toLowerCase(), p]),
  );
  return { byId, byCode };
}

export function defaultProductOrder(products: ProductDocument[]): string[] {
  return [...products]
    .sort((a, b) => {
      const diff = (b.priority ?? 0) - (a.priority ?? 0);
      if (diff !== 0) return diff;
      return (a.code ?? "").localeCompare(b.code ?? "");
    })
    .map((p) => p._id);
}

export function isCompleteProductOrder(
  order: string[],
  products: ProductDocument[],
): boolean {
  if (order.length !== products.length) return false;
  const ids = new Set(products.map((p) => p._id));
  const seen = new Set<string>();
  for (const id of order) {
    if (!ids.has(id) || seen.has(id)) return false;
    seen.add(id);
  }
  return seen.size === products.length;
}

/** Coerce plan ids that used product codes instead of Sanity _id. */
export function coerceProductOrderIds(
  order: string[],
  products: ProductDocument[],
): string[] {
  const { byId, byCode } = productIdMap(products);
  const resolved: string[] = [];
  for (const entry of order) {
    if (byId.has(entry)) {
      resolved.push(entry);
      continue;
    }
    const byCodeHit = byCode.get(entry.toLowerCase());
    if (byCodeHit) resolved.push(byCodeHit._id);
  }
  return resolved;
}

export function applyInterestBoost(
  baseOrder: readonly string[],
  products: ProductDocument[],
  interests?: string[],
): string[] {
  if (!interests?.length) return [...baseOrder];
  const { byId } = productIdMap(products);
  const matched: string[] = [];
  const rest: string[] = [];
  for (const id of baseOrder) {
    const p = byId.get(id);
    const hit = p?.interests?.some((i) => interests.includes(i));
    if (hit) matched.push(id);
    else rest.push(id);
  }
  const top = matched.slice(0, 2);
  const spill = matched.slice(2);
  const ordered = [...top, ...spill, ...rest];
  const seen = new Set<string>();
  return ordered.filter((id) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function roleBaseProductOrder(
  role: RoleSelectionValue | undefined,
  products: ProductDocument[],
): string[] {
  const { byId } = productIdMap(products);
  if (!isPersonalizedRole(role)) {
    return defaultProductOrder(products);
  }
  const priority = ROLE_PRODUCT_PRIORITY[role];
  const ordered: string[] = [];
  for (const slug of priority) {
    if (byId.has(slug)) ordered.push(slug);
  }
  for (const p of defaultProductOrder(products)) {
    if (!ordered.includes(p)) ordered.push(p);
  }
  return ordered;
}

const MODULE_CODE_TO_ID: Record<string, ProductSlug> = {
  cIV: "product-civ",
  cIGA: "product-ciga",
  cEMS: "product-cems",
  cTM: "product-ctm",
  cPdM: "product-cpdm",
  cRPA: "product-crpa",
};

export function applySuggestedModulesBoost(
  order: readonly string[],
  products: ProductDocument[],
  suggestedModules?: string[],
): string[] {
  if (!suggestedModules?.length) return [...order];
  const { byId } = productIdMap(products);
  const boostIds = suggestedModules
    .map((code) => MODULE_CODE_TO_ID[code])
    .filter((id): id is ProductSlug => Boolean(id && byId.has(id)));
  if (!boostIds.length) return [...order];
  const top = boostIds.slice(0, 2);
  const rest = order.filter((id) => !top.includes(id as ProductSlug));
  const spill = boostIds.slice(2).filter((id) => !top.includes(id));
  return [...top, ...spill, ...rest];
}

export function resolveProductOrder(
  profile: VisitorProfile,
  products: ProductDocument[],
  planOrder?: string[],
): string[] {
  if (!products.length) return [];

  let order =
    planOrder?.length ? coerceProductOrderIds(planOrder, products) : [];

  if (!isCompleteProductOrder(order, products)) {
    order = roleBaseProductOrder(profile.role, products);
  }

  order = applyInterestBoost(order, products, profile.interests);
  if (validationFocused(profile)) {
    order = applySuggestedModulesBoost(order, products, ["cIV", "cIGA", "cEMS", "cTM"]);
  } else if (complianceFocused(profile)) {
    order = applySuggestedModulesBoost(order, products, ["cIGA", "cIV", "cEMS"]);
  }
  order = applySuggestedModulesBoost(order, products, profile.suggestedModules);
  // relevantNeeds from company research (via suggestedModules set at build time)
  if (!isCompleteProductOrder(order, products)) {
    order = roleBaseProductOrder(profile.role, products);
  }
  return order;
}

export function orderProductsByIds(
  products: ProductDocument[],
  order: string[],
): ProductDocument[] {
  const { byId } = productIdMap(products);
  const ordered: ProductDocument[] = [];
  for (const id of order) {
    const p = byId.get(id);
    if (p) ordered.push(p);
  }
  for (const p of products) {
    if (!ordered.some((o) => o._id === p._id)) ordered.push(p);
  }
  return ordered;
}

export function defaultProductBlurbs(
  products: ProductDocument[],
  order: string[],
): Record<string, string> {
  const { byId } = productIdMap(products);
  const blurbs: Record<string, string> = {};
  for (const id of order) {
    const p = byId.get(id);
    if (!p) continue;
    blurbs[id] = clampWords(p.shortValue ?? p.name, 22);
  }
  return blurbs;
}

export function buildProductPageMeta(
  products: ProductDocument[],
  order: string[],
  profile?: VisitorProfile,
): { featuredProducts: string[]; productBlurbs: Record<string, string> } {
  const featuredProducts = order.slice(0, 2);
  let productBlurbs = defaultProductBlurbs(products, order);
  if (profile) {
    productBlurbs = mergeProfileProductBlurbs(
      productBlurbs,
      products,
      profile,
      order,
    );
  }
  return {
    featuredProducts,
    productBlurbs,
  };
}