import type { CompanyResearchResult, ProductDocument } from "@/sanity/types";

export function featuredProductIdsFromBridge(
  research: CompanyResearchResult | null | undefined,
  products: ProductDocument[],
  currentOrder: string[],
): { productOrder: string[]; featuredProducts: string[] } {
  const order = [...currentOrder];
  const featuredProducts = order.slice(0, 2);

  const researchVerified =
    research?.companyFound && research.insight?.researchStatus === "verified";

  if (!researchVerified) {
    return { productOrder: order, featuredProducts };
  }

  const insightIds = research?.insight?.recommendations
    ?.map((r) => r.productId)
    .filter(Boolean);
  const boostIds = (insightIds ?? []).filter(
    (id) => order.includes(id) || products.some((p) => p._id === id),
  );

  if (!research?.bridge?.length && !boostIds.length) {
    return { productOrder: order, featuredProducts };
  }

  const byName = new Map(products.map((p) => [p.name.trim().toLowerCase(), p._id]));
  for (const b of research.bridge ?? []) {
    const id = byName.get(b.product.trim().toLowerCase());
    if (id && !boostIds.includes(id)) boostIds.push(id);
  }

  const tailBoost = boostIds.filter((id) => !featuredProducts.includes(id));
  const rest = order.filter((id) => !featuredProducts.includes(id) && !tailBoost.includes(id));
  const productOrder = [...featuredProducts, ...tailBoost, ...rest];

  return { productOrder, featuredProducts };
}