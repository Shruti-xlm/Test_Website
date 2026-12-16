import type { ProductDocument, VisitorProfile } from "@/sanity/types";
import type { CompanySignalType, RelevantNeed } from "@/lib/company-research-types";
import { NEED_TO_PRODUCT_CODE } from "@/lib/company-research-types";
import type { CompanyResearchResult } from "@/sanity/types";
import { validateProductRecommendations } from "@/lib/validate-personalization-content";
import { isPersonalizedRole, type VisitorRoleValue } from "@/lib/roles";
import {
  complianceFocused,
  validationFocused,
} from "@/lib/visitor-priorities";
import {
  profileGroundedProductWhy,
  isSignalAnchoredCopy,
  isMixedValidationMonitoringCopy,
} from "@/lib/profile-product-copy";
import type { CompanyNewsHit } from "@/lib/search/tavily";

const SIGNAL_TO_NEEDS: Record<CompanySignalType, RelevantNeed[]> = {
  expansion: ["validation", "environmental_monitoring", "temperature_mapping", "predictive_maintenance"],
  product_launch: ["validation", "data_integrity", "environmental_monitoring"],
  digital_transformation: ["data_integrity", "process_automation", "validation"],
  regulatory: ["data_integrity", "validation"],
  other: ["validation", "environmental_monitoring"],
  partnership: ["validation", "data_integrity"],
  funding: ["predictive_maintenance", "validation"],
};

const ROLE_NEED_WEIGHT: Partial<Record<VisitorRoleValue, Partial<Record<RelevantNeed, number>>>> = {
  quality: {
    validation: 28,
    data_integrity: 26,
    environmental_monitoring: 12,
    temperature_mapping: 10,
    process_automation: 8,
    predictive_maintenance: 6,
  },
  validation_eng: {
    validation: 30,
    temperature_mapping: 18,
    data_integrity: 14,
    environmental_monitoring: 12,
    process_automation: 10,
    predictive_maintenance: 8,
  },
  it: {
    data_integrity: 28,
    process_automation: 26,
    validation: 22,
    environmental_monitoring: 6,
    temperature_mapping: 6,
    predictive_maintenance: 10,
  },
  lab_qc: {
    environmental_monitoring: 30,
    temperature_mapping: 28,
    validation: 14,
    data_integrity: 12,
    predictive_maintenance: 8,
    process_automation: 6,
  },
  manufacturing: {
    predictive_maintenance: 28,
    environmental_monitoring: 24,
    temperature_mapping: 22,
    validation: 16,
    data_integrity: 10,
    process_automation: 14,
  },
  exec: {
    validation: 20,
    data_integrity: 18,
    environmental_monitoring: 16,
    predictive_maintenance: 16,
    process_automation: 12,
    temperature_mapping: 12,
  },
};

const INTEREST_BOOST: Record<string, RelevantNeed> = {
  validation: "validation",
  monitoring: "environmental_monitoring",
  compliance: "data_integrity",
  cost: "predictive_maintenance",
  automation: "process_automation",
};

export type ProductPickStrength = "strong" | "moderate";

export type ScoredProductPick = {
  product: ProductDocument;
  strength: ProductPickStrength;
  score: number;
  primaryNeed: RelevantNeed;
};

const STRONG_MIN = 22;
const MODERATE_MIN = 14;
const MAX_RECS = 3;

export function canonicalNewsUrl(url: string): string {
  const trimmed = url?.trim();
  if (!trimmed) return "";
  try {
    const u = new URL(trimmed);
    u.hash = "";
    u.search = "";
    let path = u.pathname.replace(/\/$/, "");
    return `${u.hostname.toLowerCase()}${path}`.toLowerCase();
  } catch {
    return trimmed.toLowerCase();
  }
}

/** One row per canonical article URL. */
export function dedupeNewsHitsByUrl(hits: CompanyNewsHit[]): CompanyNewsHit[] {
  const seen = new Set<string>();
  const out: CompanyNewsHit[] = [];
  for (const hit of hits) {
    const key = canonicalNewsUrl(hit.url) || hit.title.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(hit);
  }
  return out;
}

export function scoreProductsForSignal(
  signalType: CompanySignalType,
  products: ProductDocument[],
  profile?: Pick<VisitorProfile, "role" | "interests">,
): ScoredProductPick[] {
  const catalog = products.filter((p) => p.code);
  const scores = new Map<string, { score: number; need: RelevantNeed }>();

  const signalNeeds = SIGNAL_TO_NEEDS[signalType] ?? SIGNAL_TO_NEEDS.other;
  signalNeeds.forEach((need, index) => {
    const code = NEED_TO_PRODUCT_CODE[need];
    const p = catalog.find((x) => x.code === code);
    if (!p) return;
    const signalWeight = 18 - index * 3;
    const prev = scores.get(p._id);
    scores.set(p._id, {
      score: (prev?.score ?? 0) + signalWeight,
      need: prev?.need ?? need,
    });
  });

  const role = profile?.role && isPersonalizedRole(profile.role) ? profile.role : undefined;
  if (role) {
    const weights = ROLE_NEED_WEIGHT[role] ?? {};
    for (const [need, weight] of Object.entries(weights) as [RelevantNeed, number][]) {
      const code = NEED_TO_PRODUCT_CODE[need];
      const p = catalog.find((x) => x.code === code);
      if (!p) continue;
      const prev = scores.get(p._id);
      scores.set(p._id, {
        score: (prev?.score ?? 0) + weight,
        need: prev?.need ?? need,
      });
    }
  }

  for (const interest of profile?.interests ?? []) {
    const need = INTEREST_BOOST[interest];
    if (!need) continue;
    const code = NEED_TO_PRODUCT_CODE[need];
    const p = catalog.find((x) => x.code === code);
    if (!p) continue;
    const prev = scores.get(p._id);
    scores.set(p._id, {
      score: (prev?.score ?? 0) + 12,
      need: prev?.need ?? need,
    });
  }

  if (profile && complianceFocused(profile)) {
    for (const need of ["data_integrity", "validation"] as RelevantNeed[]) {
      const code = NEED_TO_PRODUCT_CODE[need];
      const p = catalog.find((x) => x.code === code);
      if (!p) continue;
      const prev = scores.get(p._id);
      scores.set(p._id, {
        score: (prev?.score ?? 0) + 18,
        need: prev?.need ?? need,
      });
    }
    const cPdM = catalog.find((x) => x.code === "cPdM");
    if (cPdM && !profile.interests?.includes("cost")) {
      const prev = scores.get(cPdM._id);
      if (prev) {
        scores.set(cPdM._id, { ...prev, score: Math.max(0, prev.score - 10) });
      }
    }
  }

  const ranked = catalog
    .map((p) => {
      const entry = scores.get(p._id);
      return entry ? { product: p, score: entry.score, primaryNeed: entry.need } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.score - a.score);

  const strong = ranked.filter((r) => r.score >= STRONG_MIN);
  const moderate = ranked.filter((r) => r.score >= MODERATE_MIN && r.score < STRONG_MIN);

  const picks: ScoredProductPick[] = [];
  for (const r of strong.slice(0, MAX_RECS)) {
    picks.push({ ...r, strength: "strong" });
  }

  if (picks.length < MAX_RECS) {
    for (const r of moderate) {
      if (picks.some((p) => p.product._id === r.product._id)) continue;
      if (picks.length === 0) continue;
      picks.push({ ...r, strength: "moderate" });
      if (picks.length >= MAX_RECS) break;
    }
  }

  if (!picks.length && ranked.length) {
    const top = ranked[0]!;
    picks.push({
      product: top.product,
      score: top.score,
      primaryNeed: top.primaryNeed,
      strength: top.score >= MODERATE_MIN ? "moderate" : "strong",
    });
  }

  return picks;
}

export function chooseProductsForSignal(
  signalType: CompanySignalType,
  products: ProductDocument[],
  profile?: Pick<VisitorProfile, "role" | "interests">,
): ProductDocument[] {
  return scoreProductsForSignal(signalType, products, profile).map((p) => p.product);
}

const PRODUCT_ANGLE: Record<string, Record<RelevantNeed, string>> = {
  cIV: {
    validation:
      "Explore IQ/OQ/PQ documentation, URS-to-test traceability, and GxP-ready validation evidence workflows.",
    data_integrity: "Explore validation documentation that may strengthen audit trails for new manufacturing systems.",
    environmental_monitoring:
      "Explore validation packages that may cover environmental and utility systems tied to new manufacturing space.",
    temperature_mapping:
      "Explore validation workflows that may include qualification of controlled areas and utilities.",
    process_automation: "Explore validated automation evidence and test packages for new manufacturing lines.",
    predictive_maintenance:
      "Explore validation approaches that may cover equipment qualification alongside new capacity.",
  },
  cEMS: {
    environmental_monitoring:
      "Explore continuous environmental monitoring and excursion alerts for controlled manufacturing areas.",
    validation:
      "Explore monitoring that may complement qualification of classified and controlled spaces.",
    temperature_mapping:
      "Explore environmental monitoring alongside temperature-controlled zone oversight.",
    data_integrity: "Explore monitoring records that may support audit-ready environmental data.",
    process_automation: "Explore monitored environments that may feed automated quality workflows.",
    predictive_maintenance:
      "Explore environmental data that may inform equipment performance in production areas.",
  },
  cTM: {
    temperature_mapping:
      "Explore temperature mapping and excursion analysis for warehouses and controlled processing areas.",
    environmental_monitoring:
      "Explore mapping studies that may align with broader environmental control programs.",
    validation: "Explore mapping evidence that may support qualification of temperature-controlled zones.",
    data_integrity: "Explore mapping reports that may support audit-ready thermal qualification.",
    process_automation: "Explore mapping data that may integrate with automated monitoring programs.",
    predictive_maintenance:
      "Explore thermal profiles that may inform equipment reliability in production spaces.",
  },
  cIGA: {
    data_integrity:
      "Explore intelligent GxP audit preparation and risk scoring that may strengthen compliance visibility.",
    validation: "Explore audit-ready validation evidence aligned with quality oversight.",
    environmental_monitoring:
      "Explore audit coverage that may include environmental and monitoring records.",
    temperature_mapping: "Explore audit scope that may include thermal qualification records.",
    process_automation: "Explore audit analytics across digital and automated quality processes.",
    predictive_maintenance:
      "Explore operational audit insights that may include equipment reliability themes.",
  },
  cRPA: {
    process_automation:
      "Explore robotic process automation that may reduce manual quality paperwork with controlled workflows.",
    data_integrity: "Explore governed automation that may strengthen data integrity in quality processes.",
    validation: "Explore automation that may accelerate repeatable validation documentation tasks.",
    environmental_monitoring:
      "Explore automation that may streamline monitoring-related documentation—not a substitute for sensors.",
    temperature_mapping: "Explore automation for mapping-related reporting where manual effort is high.",
    predictive_maintenance:
      "Explore automation for maintenance and quality handoffs between operations teams.",
  },
  cPdM: {
    predictive_maintenance:
      "Explore predictive maintenance signals that may improve equipment reliability in production environments.",
    environmental_monitoring:
      "Explore equipment health alongside environmental systems in manufacturing facilities.",
    validation:
      "Explore maintenance insight that may inform re-qualification timing—not a replacement for validation protocols.",
    temperature_mapping:
      "Explore reliability themes for thermal control equipment in manufacturing spaces.",
    data_integrity: "Explore maintenance records that may support audit-ready operations.",
    process_automation: "Explore automated maintenance workflows integrated with quality processes.",
  },
};

export function buildRecommendationWhy(
  pick: ScoredProductPick,
  _signalType: CompanySignalType,
  profile?: Pick<VisitorProfile, "role" | "interests" | "lookingFor">,
): string {
  const grounded =
    profile ? profileGroundedProductWhy(pick.product, profile) : undefined;
  if (grounded) {
    if (pick.strength === "moderate") {
      return `${grounded} Additional module to explore alongside your primary focus.`;
    }
    return grounded;
  }

  const code = pick.product.code ?? "";
  const byProduct = PRODUCT_ANGLE[code];
  let base =
    byProduct?.[pick.primaryNeed] ??
    pick.product.shortValue?.trim() ??
    "Explore capabilities that may align with regulated operations.";

  if (
    profile &&
    (validationFocused(profile) || complianceFocused(profile)) &&
    (isSignalAnchoredCopy(base) || isMixedValidationMonitoringCopy(base, profile))
  ) {
    base =
      pick.product.shortValue?.trim() ??
      "Explore capabilities that may align with your role and interests.";
  }

  if (pick.strength === "moderate") {
    return `${base} Additional capability to consider—not a confirmed requirement from the public announcement.`;
  }
  return base;
}

const SIGNAL_ROLE_SECTION_TITLE: Partial<
  Record<CompanySignalType, Partial<Record<VisitorRoleValue, string>>>
> = {
  expansion: {
    quality: "Supporting the next generation of pharmaceutical manufacturing",
    validation_eng: "Validation readiness as manufacturing capacity grows",
    manufacturing: "Engineering oversight for expanding manufacturing sites",
    it: "Validated systems as manufacturing infrastructure expands",
    lab_qc: "Environmental and QC alignment for manufacturing growth",
    exec: "Operational assurance for manufacturing investments",
  },
  product_launch: {
    quality: "Quality governance for new product and system introductions",
    validation_eng: "Validation evidence for launches and system changes",
    it: "Digital quality for new product and platform releases",
    lab_qc: "Monitoring and QC for new product flows",
    manufacturing: "Production readiness for new offerings",
    exec: "Risk-aware launch and compliance visibility",
  },
  digital_transformation: {
    quality: "Compliance visibility through digital transformation",
    validation_eng: "Validated change for digital initiatives",
    it: "Governed automation and system validation",
    manufacturing: "Operational data for modernized production",
    exec: "Measurable transformation with GxP guardrails",
  },
  regulatory: {
    quality: "Audit-ready quality and compliance programs",
    validation_eng: "Validation evidence for regulatory scrutiny",
    it: "Controlled systems under regulatory pressure",
    lab_qc: "Monitoring integrity under regulatory focus",
    exec: "Leadership view of compliance risk",
  },
};

const SIGNAL_TITLE_FALLBACK: Record<CompanySignalType, string> = {
  expansion: "Manufacturing growth and operational readiness",
  product_launch: "Launch readiness in regulated environments",
  digital_transformation: "Digital operations with GxP guardrails",
  regulatory: "Compliance and audit readiness",
  other: "Relevant capabilities for regulated operations",
  partnership: "Collaboration-ready quality operations",
  funding: "Scaling quality operations responsibly",
};

const CODE_TO_NEED: Record<string, RelevantNeed> = {
  cIV: "validation",
  cEMS: "environmental_monitoring",
  cTM: "temperature_mapping",
  cIGA: "data_integrity",
  cPdM: "predictive_maintenance",
  cRPA: "process_automation",
};

/** Re-score recommendations when role/interests are known (no new search / AI). */
export function refreshInsightForProfile(
  research: CompanyResearchResult,
  products: ProductDocument[],
  profile: Pick<VisitorProfile, "role" | "interests">,
): CompanyResearchResult {
  const insight = research.insight;
  if (!insight || insight.researchStatus !== "verified") return research;

  const signalType = (insight.activityType ?? "other") as CompanySignalType;
  const scoredPicks = scoreProductsForSignal(signalType, products, profile);
  if (!scoredPicks.length) return research;

  const recommendations = validateProductRecommendations(
    scoredPicks.map((pick) => ({
      product: pick.product.name,
      productId: pick.product._id,
      productCode: pick.product.code,
      productDescription: (pick.product.shortValue ?? "").split(/\s+/).slice(0, 22).join(" "),
      why: buildRecommendationWhy(pick, signalType, profile),
      linkLabel: `Explore ${pick.product.code ?? pick.product.name}`,
      href: `#${pick.product._id}`,
    })),
    products,
  );

  const relevantNeeds: RelevantNeed[] = [];
  for (const r of recommendations) {
    const p = products.find((x) => x._id === r.productId);
    const need = p?.code ? CODE_TO_NEED[p.code] : undefined;
    if (need && !relevantNeeds.includes(need)) relevantNeeds.push(need);
  }

  return {
    ...research,
    relevantNeeds: relevantNeeds.length ? relevantNeeds : research.relevantNeeds,
    insight: {
      ...insight,
      recommendations,
    },
    bridge: recommendations.map((r, i) => ({
      signalIndex: i,
      product: r.product,
      why: r.why,
      ctaLabel: r.linkLabel,
    })),
  };
}

export function buildInsightSectionTitle(
  signalType: CompanySignalType,
  role?: string,
): string {
  if (role && isPersonalizedRole(role)) {
    const specific = SIGNAL_ROLE_SECTION_TITLE[signalType]?.[role];
    if (specific) return specific;
  }
  return SIGNAL_TITLE_FALLBACK[signalType] ?? SIGNAL_TITLE_FALLBACK.other;
}