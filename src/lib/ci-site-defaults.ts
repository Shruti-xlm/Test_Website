import type { SectionDocument, SectionKind, SectionLayoutPick } from "@/sanity/types";

/** Default section order & variants mirroring continuousintelligence.ai home. */
const CI_HOME_SEQUENCE: { kind: SectionKind; variant: string }[] = [
  { kind: "hero", variant: "ci" },
  { kind: "howItWorks", variant: "steps" },
  { kind: "roi", variant: "tabs" },
  { kind: "testimonials", variant: "carousel" },
  { kind: "insights", variant: "cards" },
  { kind: "products", variant: "tabs" },
  { kind: "faq", variant: "accordion" },
  { kind: "cta", variant: "card" },
  { kind: "contact", variant: "officesPlusForm" },
];

export function buildCiHomeLayout(sections: SectionDocument[]): SectionLayoutPick[] {
  const byKind = new Map(sections.map((s) => [s.kind, s]));
  const layout: SectionLayoutPick[] = [];
  for (const item of CI_HOME_SEQUENCE) {
    const doc = byKind.get(item.kind);
    if (!doc) continue;
    layout.push({ id: doc._id, kind: item.kind, variant: item.variant });
  }
  return layout;
}

export function ciSectionSurfaces(layout: SectionLayoutPick[]): Record<string, "light"> {
  const surfaces: Record<string, "light"> = {};
  layout.forEach((item, index) => {
    surfaces[`${item.kind}-${index}`] = "light";
  });
  return surfaces;
}