import { SECTION_ORDER, type SectionKind } from "@/sanity/types";

export const SECTION_REGISTRY = {
  hero: ["ci", "centered", "split", "withStats"] as const,
  products: ["tabs", "grid", "products-featured", "featuredPlusGrid", "list"] as const,
  howItWorks: ["steps", "timeline"] as const,
  roi: ["tabs", "beforeAfterCards"] as const,
  stats: ["strip", "cards"] as const,
  testimonials: ["carousel", "grid"] as const,
  insights: ["cards", "featured", "company-insight"] as const,
  faq: ["accordion", "twoColumn"] as const,
  cta: ["band", "card"] as const,
  contact: ["officesPlusForm"] as const,
} as const satisfies Record<SectionKind, readonly string[]>;

export type SectionVariantMap = {
  [K in SectionKind]: (typeof SECTION_REGISTRY)[K][number];
};

export type SectionLayoutItem = {
  [K in SectionKind]: {
    id: string;
    kind: K;
    variant: SectionVariantMap[K];
  };
}[SectionKind];

export const VARIANT_GUIDANCE: Record<
  SectionKind,
  { variant: string; when: string }[]
> = {
  hero: [
    { variant: "split", when: "Default marketing balance; pair copy with visual." },
    { variant: "centered", when: "Narrow message, launch or campaign focus." },
    {
      variant: "withStats",
      when: "Exec or ROI-focused visitors; lead with proof metrics.",
    },
  ],
  products: [
    { variant: "grid", when: "Equal weight across modules (general site default)." },
    { variant: "tabs", when: "CI home: horizontal app tabs + detail panel." },
    {
      variant: "products-featured",
      when: "Personalized roles: top 2 featured + compact also-explore row.",
    },
    {
      variant: "featuredPlusGrid",
      when: "Legacy layout; one hero product plus grid.",
    },
    { variant: "list", when: "Dense comparison; IT or validation engineers." },
  ],
  howItWorks: [
    { variant: "steps", when: "Standard three-step story." },
    { variant: "timeline", when: "Longer implementation narrative." },
  ],
  roi: [
    { variant: "tabs", when: "Multiple ROI angles; default for most roles." },
    { variant: "beforeAfterCards", when: "Executive cost narrative." },
  ],
  stats: [
    { variant: "strip", when: "Compact proof band under hero." },
    { variant: "cards", when: "Emphasize each metric." },
  ],
  testimonials: [
    { variant: "carousel", when: "Single spotlight quote." },
    { variant: "grid", when: "Social proof from multiple personas." },
  ],
  insights: [
    { variant: "cards", when: "Three articles equal weight." },
    { variant: "featured", when: "One flagship article." },
    {
      variant: "company-insight",
      when: "Grounded public news signals for a named company.",
    },
  ],
  faq: [
    { variant: "accordion", when: "Mobile-friendly default." },
    { variant: "twoColumn", when: "Long FAQ sets for quality/IT." },
  ],
  cta: [
    { variant: "band", when: "Full-width demo push." },
    { variant: "card", when: "Softer close before contact." },
  ],
  contact: [
    { variant: "officesPlusForm", when: "Always use for contact." },
  ],
};

export function getDefaultVariant(kind: SectionKind): string {
  return SECTION_REGISTRY[kind][0];
}

export function coerceVariant(
  kind: SectionKind,
  variant: string | undefined,
): string {
  const allowed = SECTION_REGISTRY[kind] as readonly string[];
  if (variant && allowed.includes(variant)) return variant;
  return allowed[0];
}

export function formatVariantCatalogForPrompt(): string {
  return (Object.keys(SECTION_REGISTRY) as SectionKind[])
    .map((kind) => {
      const lines = VARIANT_GUIDANCE[kind]
        .map((v) => `  - ${v.variant}: ${v.when}`)
        .join("\n");
      return `${kind}:\n${lines}`;
    })
    .join("\n\n");
}

export function defaultSectionLayout(
  sections: { _id: string; kind: SectionKind }[],
): SectionLayoutItem[] {
  const byKind = new Map(sections.map((s) => [s.kind, s]));
  const layout: SectionLayoutItem[] = [];
  for (const kind of SECTION_ORDER) {
    const doc = byKind.get(kind);
    if (!doc) continue;
    layout.push({
      id: doc._id,
      kind,
      variant: getDefaultVariant(kind),
    } as SectionLayoutItem);
  }
  return layout;
}