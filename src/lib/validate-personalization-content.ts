import type { CompanyInsightRecommendation, ProductDocument } from "@/sanity/types";
const STAT_IN_TEXT = /\b\d{1,3}(\.\d+)?%|\$\d|million|billion\b/i;
const NEEDS_CLAIM = /\b(needs|requires|must have|purchased|uses our|already using)\b/i;

export function validateProductRecommendations(
  recs: CompanyInsightRecommendation[],
  products: ProductDocument[],
): CompanyInsightRecommendation[] {
  const byId = new Map(products.map((p) => [p._id, p]));
  const byName = new Map(products.map((p) => [p.name.trim().toLowerCase(), p]));
  const seen = new Set<string>();
  const out: CompanyInsightRecommendation[] = [];

  for (const r of recs) {
    const p = byId.get(r.productId) ?? byName.get(r.product.toLowerCase());
    if (!p || seen.has(p._id)) continue;
    seen.add(p._id);
    const why = sanitizeRecommendationWhy(r.why) || sanitizeVisitorCopy(r.why);
    if (!why) continue;
    const href = r.href?.startsWith("#") ? `#${p._id}` : r.href;
    out.push({
      product: p.name,
      productId: p._id,
      productCode: p.code,
      productDescription: (p.shortValue ?? "").split(/\s+/).slice(0, 22).join(" "),
      why,
      linkLabel: r.linkLabel?.trim() || `Explore ${p.code ?? p.name}`,
      href: href || `#${p._id}`,
    });
    if (out.length >= 3) break;
  }
  return out;
}

export function sanitizeVisitorCopy(text: string): string {
  let t = text.replace(/\s+/g, " ").trim();
  if (!t || t.length < 8) return "";
  if (NEEDS_CLAIM.test(t)) {
    t = t.replace(NEEDS_CLAIM, "may explore");
  }
  return t.split(/\s+/).slice(0, 22).join(" ");
}

export function sanitizeRecommendationWhy(text: string): string {
  let t = text.replace(/\s+/g, " ").trim();
  if (!t || t.length < 12) return "";
  if (NEEDS_CLAIM.test(t)) {
    t = t.replace(NEEDS_CLAIM, "may explore");
  }
  return t.split(/\s+/).slice(0, 38).join(" ");
}

export function validateOpportunityMessage(message: string): string {
  let m = sanitizeVisitorCopy(message);
  if (!m) return "";
  if (STAT_IN_TEXT.test(m)) return "";
  if (!/\b(explore|may|often|support|designed|consider|strengthen|improve)\b/i.test(m)) {
    m = `Explore how these capabilities may support your operations: ${m}`;
  }
  return m.split(/\s+/).slice(0, 35).join(" ");
}

export function assertNoVisitorNewsHeadline(text: string, headline?: string): boolean {
  if (!headline?.trim()) return true;
  const h = headline.trim().toLowerCase();
  return !text.toLowerCase().includes(h.slice(0, Math.min(40, h.length)));
}