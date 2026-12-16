import type { SectionKind, SectionLayoutPick, VisitorProfile } from "@/sanity/types";
import { isPersonalizedRole, type VisitorRoleValue } from "@/lib/roles";
import { complianceFocused } from "@/lib/visitor-priorities";
import {
  SECTION_REGISTRY,
  coerceVariant,
  getDefaultVariant,
} from "@/lib/section-registry";

export type SectionDensity = "compact" | "balanced" | "spacious";
export type ImageEmphasis = "photo" | "diagram" | "data";

export interface RoleTheme {
  sectionOrder: SectionKind[];
  preferredVariants: Partial<Record<SectionKind, string>>;
  density: SectionDensity;
  imageStyle: ImageEmphasis;
  /** Kinds that should use tinted surface when possible */
  tintKinds: SectionKind[];
}

const BASE_MIDDLE: SectionKind[] = [
  "products",
  "howItWorks",
  "roi",
  "stats",
  "testimonials",
  "insights",
  "faq",
];

export const ROLE_THEMES: Record<VisitorRoleValue, RoleTheme> = {
  quality: {
    sectionOrder: ["products", "faq", "roi", "stats", "testimonials", "howItWorks", "insights"],
    preferredVariants: {
      hero: "split",
      products: "products-featured",
      faq: "twoColumn",
      testimonials: "grid",
      roi: "tabs",
      cta: "card",
    },
    density: "balanced",
    imageStyle: "diagram",
    tintKinds: ["faq", "stats", "testimonials"],
  },
  validation_eng: {
    sectionOrder: ["products", "howItWorks", "roi", "faq", "stats", "insights", "testimonials"],
    preferredVariants: {
      hero: "split",
      products: "products-featured",
      howItWorks: "timeline",
      faq: "twoColumn",
      insights: "featured",
    },
    density: "spacious",
    imageStyle: "diagram",
    tintKinds: ["howItWorks", "products", "faq"],
  },
  it: {
    sectionOrder: ["products", "howItWorks", "roi", "faq", "stats", "testimonials", "insights"],
    preferredVariants: {
      hero: "centered",
      products: "products-featured",
      roi: "tabs",
      howItWorks: "steps",
    },
    density: "compact",
    imageStyle: "data",
    tintKinds: ["products", "roi"],
  },
  lab_qc: {
    sectionOrder: ["products", "stats", "howItWorks", "roi", "testimonials", "faq", "insights"],
    preferredVariants: {
      hero: "split",
      products: "products-featured",
      stats: "strip",
      testimonials: "carousel",
    },
    density: "balanced",
    imageStyle: "photo",
    tintKinds: ["stats", "products"],
  },
  manufacturing: {
    sectionOrder: ["products", "roi", "stats", "howItWorks", "testimonials", "faq", "insights"],
    preferredVariants: {
      hero: "withStats",
      products: "products-featured",
      roi: "beforeAfterCards",
      stats: "cards",
    },
    density: "balanced",
    imageStyle: "data",
    tintKinds: ["roi", "stats"],
  },
  exec: {
    sectionOrder: ["roi", "stats", "products", "testimonials", "howItWorks", "insights", "faq"],
    preferredVariants: {
      hero: "withStats",
      roi: "beforeAfterCards",
      stats: "cards",
      cta: "band",
      insights: "featured",
      products: "products-featured",
    },
    density: "spacious",
    imageStyle: "data",
    tintKinds: ["roi", "stats", "hero"],
  },
};

export function getRoleTheme(profile: VisitorProfile): RoleTheme | null {
  if (!isPersonalizedRole(profile.role)) return null;
  const base = ROLE_THEMES[profile.role];
  if (!complianceFocused(profile)) return base;

  return {
    ...base,
    sectionOrder: [
      "products",
      "faq",
      "roi",
      "stats",
      "howItWorks",
      "testimonials",
      "insights",
    ],
    preferredVariants: {
      ...base.preferredVariants,
      faq: "twoColumn",
      roi: "tabs",
      cta: "card",
      products: "products-featured",
    },
    tintKinds: [...new Set([...base.tintKinds, "faq" as const, "roi" as const])],
  };
}

export type SectionSurface = "light" | "tint";

export function applyThemeToLayout(
  layout: SectionLayoutPick[],
  profile: VisitorProfile,
): { layout: SectionLayoutPick[]; surfaces: Record<string, SectionSurface> } {
  const theme = getRoleTheme(profile);
  const surfaces: Record<string, SectionSurface> = {};

  const withVariants = layout.map((item) => {
    const preferred = theme?.preferredVariants[item.kind];
    const variant = preferred
      ? coerceVariant(item.kind, preferred)
      : coerceVariant(item.kind, item.variant);
    return { ...item, variant };
  });

  let prevVariant = "";
  const rhythmFixed = withVariants.map((item, index) => {
    let variant = item.variant;
    if (variant === prevVariant) {
      const alt = (SECTION_REGISTRY[item.kind] as readonly string[]).find(
        (v) => v !== variant,
      );
      if (alt) variant = alt;
    }
    prevVariant = variant;
    surfaces[`${item.kind}-${index}`] = index % 2 === 0 ? "light" : "tint";
    return { ...item, variant };
  });

  return { layout: rhythmFixed, surfaces };
}

export function orderKindsForRole(
  kinds: SectionKind[],
  profile: VisitorProfile,
): SectionKind[] {
  const theme = getRoleTheme(profile);
  if (!theme) return kinds;
  const order = theme.sectionOrder;
  return [...kinds].sort((a, b) => {
    const ai = order.indexOf(a);
    const bi = order.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
}

export function defaultVariantForKind(
  kind: SectionKind,
  profile: VisitorProfile,
): string {
  const theme = getRoleTheme(profile);
  return coerceVariant(
    kind,
    theme?.preferredVariants[kind] ?? getDefaultVariant(kind),
  );
}