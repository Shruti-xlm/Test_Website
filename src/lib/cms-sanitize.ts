import type { ProductDocument, SectionDocument } from "@/sanity/types";

const LEGACY_RE = /veridian|vvalidate/i;

const REPLACEMENTS: [RegExp, string][] = [
  [/Veridian\s+Validate/gi, "Continuous Intelligent Validation (cIV)"],
  [/vValidate/gi, "cIV"],
  [/Veridian/gi, "xLM"],
];

export function containsLegacyBrand(raw: string): boolean {
  return LEGACY_RE.test(raw);
}

export function scrubLegacyBrandJson<T>(value: T): T {
  const raw = JSON.stringify(value);
  if (!containsLegacyBrand(raw)) return value;
  let next = raw;
  for (const [pattern, replacement] of REPLACEMENTS) {
    next = next.replace(pattern, replacement);
  }
  return JSON.parse(next) as T;
}

export function sanitizeSections(sections: SectionDocument[]): SectionDocument[] {
  return scrubLegacyBrandJson(sections);
}

export function sanitizeProducts(products: ProductDocument[]): ProductDocument[] {
  const scrubbed = scrubLegacyBrandJson(products);
  return scrubbed.filter((p) => {
    const blob = `${p._id} ${p.name} ${p.code ?? ""} ${p.shortValue ?? ""}`;
    return !LEGACY_RE.test(blob);
  });
}