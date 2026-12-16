import type {
  HowStep,
  PersonalizationPayload,
  ProductDocument,
  SectionDocument,
  VisitorProfile,
} from "@/sanity/types";
import { getRoleLabel, isPersonalizedRole } from "@/lib/roles";
import { complianceFocused, validationFocused } from "@/lib/visitor-priorities";
import {
  isMixedValidationMonitoringCopy,
  isSignalAnchoredCopy,
  profileGroundedProductBlurb,
} from "@/lib/profile-product-copy";
import { clampWords } from "@/lib/page-plan";

type HowTheme = "compliance" | "validation" | "monitoring" | "operations" | "executive" | "integration";

const GENERIC_HEADINGS = /^how (we work|it works)|streamlined compliance workflow/i;

const THEME_STEPS: Record<
  HowTheme,
  { heading: string; subheading: string; steps: HowStep[] }
> = {
  compliance: {
    heading: "Inspection-ready compliance in three phases",
    subheading:
      "Map GxP risk, automate evidence and CAPA linkages, then keep audit trails continuously reviewable.",
    steps: [
      {
        number: "01",
        title: "Assess",
        description:
          "Inventory systems, data flows, and open findings to prioritize compliance risk before inspectors do.",
      },
      {
        number: "02",
        title: "Govern",
        description:
          "Configure controlled workflows, automated evidence capture, and role-based approvals across quality systems.",
      },
      {
        number: "03",
        title: "Assure",
        description:
          "Run continuous monitoring of audit metrics, deviations, and remediation status with human sign-off where required.",
        badge: "Always on",
      },
    ],
  },
  validation: {
    heading: "From URS to released systems—without spreadsheet drag",
    subheading:
      "Scope qualification work, execute protocols with trace matrices, then sustain change control after go-live.",
    steps: [
      {
        number: "01",
        title: "Scope",
        description:
          "Translate user requirements into risk-ranked validation packages tied to your release calendar.",
      },
      {
        number: "02",
        title: "Execute",
        description:
          "Generate, run, and reconcile IQ/OQ/PQ evidence with live requirements traceability and reviewer checkpoints.",
      },
      {
        number: "03",
        title: "Sustain",
        description:
          "Re-qualify after every material change with regression packs and an always-current validation spine.",
        badge: "Change-aware",
      },
    ],
  },
  monitoring: {
    heading: "Connected monitoring that replaces reactive fire drills",
    subheading:
      "Instrument critical assets, automate excursion handling, and keep environmental data audit-defensible.",
    steps: [
      {
        number: "01",
        title: "Connect",
        description:
          "Onboard chambers, utilities, and cold chain assets with mapped limits and escalation paths.",
      },
      {
        number: "02",
        title: "Monitor",
        description:
          "Stream live readings, trend excursions, and attach investigational context without paper logs.",
      },
      {
        number: "03",
        title: "Respond",
        description:
          "Route alerts to QA and operations with pre-built CAPA hooks and signed monitoring summaries.",
        badge: "24/7 signal",
      },
    ],
  },
  operations: {
    heading: "Predictable operations with quality still in the loop",
    subheading:
      "Baseline equipment health, align maintenance with batches, and feed qualification triggers when risk shifts.",
    steps: [
      {
        number: "01",
        title: "Baseline",
        description:
          "Profile critical assets, failure modes, and production constraints that affect release decisions.",
      },
      {
        number: "02",
        title: "Predict",
        description:
          "Use operational signals to schedule maintenance and spare-part actions before unplanned downtime.",
      },
      {
        number: "03",
        title: "Release",
        description:
          "Hand verified maintenance outcomes to quality with traceable evidence for re-qualification when needed.",
        badge: "Ops + QA",
      },
    ],
  },
  integration: {
    heading: "Continuous qualification for IT-led change",
    subheading:
      "Inventory digital systems, automate regression evidence after patches, and keep releases unblocked.",
    steps: [
      {
        number: "01",
        title: "Inventory",
        description:
          "Map applications, integrations, and Part 11 controls that must stay qualified after every change.",
      },
      {
        number: "02",
        title: "Qualify",
        description:
          "Run automated regression and validation packs after upgrades, cloud migrations, or vendor releases.",
      },
      {
        number: "03",
        title: "Operate",
        description:
          "Publish release readiness dashboards for QA partners with human approval on exceptions only.",
        badge: "Release-ready",
      },
    ],
  },
  executive: {
    heading: "Prove quality ROI in three board-ready moves",
    subheading:
      "Align modules to portfolio risk, quantify outcomes, and report progress without bespoke slide builds.",
    steps: [
      {
        number: "01",
        title: "Align",
        description:
          "Prioritize validation, monitoring, and audit modules against regulatory exposure and capacity plans.",
      },
      {
        number: "02",
        title: "Prove",
        description:
          "Stack outcome metrics across featured modules with before/after baselines your finance team can trust.",
      },
      {
        number: "03",
        title: "Scale",
        description:
          "Roll prioritized capabilities plant-by-plant with shared governance and milestone tracking.",
        badge: "Portfolio view",
      },
    ],
  },
};

function productCodes(featured: ProductDocument[]): string[] {
  return featured.map((p) => p.code ?? "").filter(Boolean);
}

function resolveHowTheme(
  profile: VisitorProfile,
  featured: ProductDocument[],
): HowTheme {
  const codes = productCodes(featured);
  const interests = profile.interests ?? [];

  if (profile.role === "exec") return "executive";
  if (
    profile.role === "it" &&
    !interests.includes("compliance") &&
    !complianceFocused(profile) &&
    !codes.includes("cIGA") &&
    !codes.includes("cIV")
  ) {
    return "integration";
  }
  if (
    validationFocused(profile) ||
    interests.includes("validation") ||
    codes.includes("cIV")
  ) {
    return "validation";
  }
  if (interests.includes("monitoring") || codes.some((c) => c === "cEMS" || c === "cTM")) {
    return "monitoring";
  }
  if (complianceFocused(profile) || interests.includes("compliance") || codes.includes("cIGA")) {
    return "compliance";
  }
  if (
    interests.includes("cost") ||
    codes.includes("cPdM") ||
    profile.role === "manufacturing"
  ) {
    return "operations";
  }
  if (profile.role === "lab_qc") return "monitoring";
  if (profile.role === "validation_eng") return "validation";
  if (profile.role === "quality") return "compliance";
  return "compliance";
}

function featureLabel(p: ProductDocument): string {
  return p.code ?? p.name ?? "xLM module";
}

const COMPLEMENTARY: Record<string, string[]> = {
  cIV: ["cIGA", "cRPA"],
  cIGA: ["cIV"],
  cEMS: ["cTM"],
  cTM: ["cEMS"],
  cRPA: ["cIV", "cIGA"],
  cPdM: ["cRPA"],
};

function secondaryForTheme(
  primary: ProductDocument,
  secondary: ProductDocument | undefined,
  theme: HowTheme,
): ProductDocument | undefined {
  if (!secondary || !primary.code || !secondary.code) return undefined;
  if (theme === "validation" && (secondary.code === "cEMS" || secondary.code === "cTM")) {
    return undefined;
  }
  if (theme === "monitoring" && (secondary.code === "cIV" || secondary.code === "cIGA")) {
    return undefined;
  }
  const allowed = COMPLEMENTARY[primary.code] ?? [];
  return allowed.includes(secondary.code) ? secondary : undefined;
}

function weaveFeaturedProducts(
  steps: HowStep[],
  featured: ProductDocument[],
  theme: HowTheme,
  profile: VisitorProfile,
  blurbs?: Record<string, string>,
): HowStep[] {
  if (!featured.length) return steps;
  const [primary, rawSecondary] = featured;
  const secondary = secondaryForTheme(primary, rawSecondary, theme);
  const groundedBlurb = profileGroundedProductBlurb(primary, profile);
  const primaryBlurb =
    groundedBlurb ||
    blurbs?.[primary._id]?.trim() ||
    primary.shortValue?.trim() ||
    primary.name?.trim() ||
    "";

  return steps.map((step, i) => {
    if (theme === "validation" && primary.code === "cIV" && i === 0) {
      return {
        ...step,
        description: clampWords(
          "Inventory systems and changes that need URS, risk-ranked protocols, and traceable validation evidence this cycle.",
          32,
        ),
      };
    }
    if (i === 1 && primary) {
      const label = featureLabel(primary);
      const description = clampWords(
        `${step.description} Focus on ${label}${primaryBlurb ? `: ${clampWords(primaryBlurb, 16)}` : "."}`.trim(),
        32,
      );
      return { ...step, description };
    }
    if (i === 2 && secondary && theme !== "validation") {
      const description = clampWords(
        `${step.description} Where relevant, extend with ${featureLabel(secondary)}.`,
        32,
      );
      return { ...step, description };
    }
    if (i === 2 && theme === "validation" && secondary?.code === "cIGA") {
      return {
        ...step,
        description: clampWords(
          `${step.description} Pair ongoing traceability with ${featureLabel(secondary)} audit evidence where useful.`,
          32,
        ),
      };
    }
    return { ...step };
  });
}

export function synthesizeHowItWorks(
  profile: VisitorProfile,
  products: ProductDocument[],
  featuredProductIds: string[],
  productBlurbs?: Record<string, string>,
): { heading: string; subheading: string; steps: HowStep[] } {
  const byId = new Map(products.map((p) => [p._id, p]));
  const featured = featuredProductIds
    .map((id) => byId.get(id))
    .filter((p): p is ProductDocument => Boolean(p))
    .slice(0, 2);

  const theme = resolveHowTheme(profile, featured);
  const pack = THEME_STEPS[theme];
  const roleLabel = getRoleLabel(profile.role);
  let subheading = pack.subheading;
  if (roleLabel && isPersonalizedRole(profile.role)) {
    subheading = clampWords(
      `${pack.subheading} Shaped for ${roleLabel.toLowerCase()} priorities and your selected interests.`,
      25,
    );
  }

  const steps = weaveFeaturedProducts(
    pack.steps,
    featured,
    theme,
    profile,
    productBlurbs,
  );
  return {
    heading: clampWords(pack.heading, 10),
    subheading,
    steps,
  };
}

function isGenericHowHeading(heading?: string): boolean {
  if (!heading?.trim()) return true;
  return GENERIC_HEADINGS.test(heading.trim());
}

const HOW_PRODUCT_CODE_RE = /\bc(?:IV|IGA|EMS|TM|PdM|RPA)\b/i;

function shouldKeepHowCopy(
  text: string | undefined,
  profile: VisitorProfile,
  theme: HowTheme,
): boolean {
  if (!text?.trim() || text.trim().length < 20) return false;
  if (isMixedValidationMonitoringCopy(text, profile)) return false;
  if (theme === "validation" && /\bcEMS|\bcTM\b/i.test(text)) return false;
  if (validationFocused(profile) && isSignalAnchoredCopy(text)) return false;
  if (
    validationFocused(profile) &&
    /\bintegrate with\b/i.test(text) &&
    HOW_PRODUCT_CODE_RE.test(text)
  ) {
    return false;
  }
  return true;
}

function mergeStepBadges(from: HowStep[] | undefined, onto: HowStep[]): HowStep[] {
  return onto.map((step, i) => ({
    ...step,
    badge: from?.[i]?.badge ?? step.badge,
  }));
}

export function personalizeHowItWorksSection(
  section: SectionDocument,
  profile: VisitorProfile,
  products: ProductDocument[],
  featuredProductIds: string[],
  productBlurbs?: Record<string, string>,
): SectionDocument {
  if (!isPersonalizedRole(profile.role) && !profile.interests?.length) {
    return section;
  }

  const synth = synthesizeHowItWorks(
    profile,
    products,
    featuredProductIds,
    productBlurbs,
  );

  const theme = resolveHowTheme(
    profile,
    featuredProductIds
      .map((id) => products.find((p) => p._id === id))
      .filter((p): p is ProductDocument => Boolean(p)),
  );
  const keepCmsHeading =
    section.heading &&
    !isGenericHowHeading(section.heading) &&
    shouldKeepHowCopy(section.heading, profile, theme);
  const keepCmsSub =
    section.subheading &&
    section.subheading !== synth.subheading &&
    shouldKeepHowCopy(section.subheading, profile, theme);

  return {
    ...section,
    heading: keepCmsHeading ? clampWords(section.heading!, 10) : synth.heading,
    subheading: keepCmsSub ? clampWords(section.subheading!, 25) : synth.subheading,
    steps: mergeStepBadges(section.steps, synth.steps),
  };
}

function baseTagScore(
  section: SectionDocument,
  payload: PersonalizationPayload,
): number {
  let score = section.priority ?? 0;
  if (isPersonalizedRole(payload.role) && section.roles?.includes(payload.role)) {
    score += 3;
  }
  for (const interest of payload.interests ?? []) {
    if (section.interests?.includes(interest)) score += 2;
  }
  if (payload.industry && section.industries?.includes(payload.industry)) score += 1;
  return score;
}

export function scoreHowItWorksSection(
  section: SectionDocument,
  payload: PersonalizationPayload,
  featuredCodes: string[],
): number {
  let score = baseTagScore(section, payload);
  const blob = [
    section.heading,
    section.subheading,
    ...(section.steps ?? []).map((s) => `${s.title} ${s.description}`),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (complianceFocused(payload)) {
    if (/\b(compliance|audit|gxp|capa|inspection)\b/.test(blob)) score += 4;
    if (/\b(maintenance|uptime|predictive)\b/.test(blob) && !payload.interests?.includes("cost")) {
      score -= 2;
    }
  }

  for (const code of featuredCodes) {
    if (blob.includes(code.toLowerCase())) score += 3;
  }

  for (const interest of payload.interests ?? []) {
    if (section.interests?.includes(interest)) score += 5;
    if (blob.includes(interest)) score += 1;
  }

  if (payload.role && section._id.includes(payload.role)) score += 2;

  return score;
}

export function pickBestHowItWorksSection(
  candidates: SectionDocument[],
  payload: PersonalizationPayload,
  featuredCodes: string[],
): SectionDocument | undefined {
  if (!candidates.length) return undefined;
  const ranked = [...candidates].sort(
    (a, b) =>
      scoreHowItWorksSection(b, payload, featuredCodes) -
      scoreHowItWorksSection(a, payload, featuredCodes),
  );
  const top = ranked[0]!;
  const topScore = scoreHowItWorksSection(top, payload, featuredCodes);
  if (topScore > 0) return top;
  return candidates.find((s) => s.isDefault) ?? top;
}

export function applyHowItWorksPersonalization(
  sections: SectionDocument[],
  profile: VisitorProfile,
  products: ProductDocument[],
  featuredProductIds: string[],
  productBlurbs?: Record<string, string>,
): SectionDocument[] {
  return sections.map((s) =>
    s.kind === "howItWorks"
      ? personalizeHowItWorksSection(
          s,
          profile,
          products,
          featuredProductIds,
          productBlurbs,
        )
      : s,
  );
}