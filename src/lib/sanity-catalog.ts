import type { ProductDocument, SectionDocument, VisitorProfile } from "@/sanity/types";
import { buildRoleGuidanceForPrompt, getRoleLabel } from "@/lib/roles";

function excerpt(text: string | undefined, max = 120): string {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export function summarizeSectionsForPrompt(sections: SectionDocument[]) {
  return sections.map((s) => ({
    id: s._id,
    kind: s.kind,
    title: s.title ?? "",
    heading: excerpt(s.heading),
    subheading: excerpt(s.subheading),
    roles: s.roles ?? [],
    interests: s.interests ?? [],
    industries: s.industries ?? [],
    isDefault: Boolean(s.isDefault),
    priority: s.priority ?? 0,
  }));
}

export function summarizeProductsForPrompt(products: ProductDocument[]) {
  return products.map((p) => ({
    id: p._id,
    code: p.code ?? "",
    name: p.name,
    shortValue: excerpt(p.shortValue),
    roles: p.roles ?? [],
    interests: p.interests ?? [],
    industries: p.industries ?? [],
    priority: p.priority ?? 0,
  }));
}

export function buildChatKnowledgeContext(
  sections: SectionDocument[],
  products: ProductDocument[],
): string {
  const faq = sections
    .filter((s) => s.kind === "faq")
    .flatMap((s) => s.faqs ?? [])
    .slice(0, 12)
    .map((f) => `Q: ${f.question}\nA: ${f.answer}`)
    .join("\n\n");

  const productLines = products
    .map(
      (p) =>
        `- ${p.code ?? ""} ${p.name}: ${p.shortValue ?? ""} | bullets: ${(p.bullets ?? []).join("; ")}`,
    )
    .join("\n");

  const heroHeadings = sections
    .filter((s) => s.kind === "hero")
    .map((s) => s.heading)
    .filter(Boolean)
    .join(" | ");

  return [
    `Products:\n${productLines}`,
    heroHeadings ? `Hero variants: ${heroHeadings}` : "",
    faq ? `FAQs:\n${faq}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function formatProfile(profile: VisitorProfile): string {
  const roleLabel = getRoleLabel(profile.role);
  const { email: _email, ...safe } = profile as VisitorProfile & { email?: string };
  return JSON.stringify(
    { ...safe, roleLabel: roleLabel || undefined },
    null,
    2,
  );
}

export { buildRoleGuidanceForPrompt } from "@/lib/roles";