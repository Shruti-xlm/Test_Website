import type { ProductDocument, VisitorProfile } from "@/sanity/types";
import { getRoleLabel, isPersonalizedRole } from "@/lib/roles";
import { complianceFocused, validationFocused } from "@/lib/visitor-priorities";
function clampWords(text: string, max: number): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .join(" ");
}

const EXPANSION_LANG =
  /\b(facility|facilities|system expansion|manufacturing site|new facility|plant|campus|buildout|capacity grow|announced)\b/i;

const PRODUCT_CODE_RE = /\bc(?:IV|IGA|EMS|TM|PdM|RPA)\b/gi;

export function isSignalAnchoredCopy(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  return EXPANSION_LANG.test(t);
}

/** Validation + monitoring products named together without a clear monitoring interest. */
export function isMixedValidationMonitoringCopy(
  text: string,
  profile?: Pick<VisitorProfile, "interests">,
): boolean {
  const hits = text.match(PRODUCT_CODE_RE) ?? [];
  const codes = new Set(hits.map((c) => c.toLowerCase()));
  if (codes.size < 2) return false;
  const hasValidation = codes.has("civ") || codes.has("ciga");
  const hasMonitoring = codes.has("cems") || codes.has("ctm");
  if (!hasValidation || !hasMonitoring) return false;
  if (profile?.interests?.includes("monitoring")) return false;
  return true;
}

export function profileGroundedProductWhy(
  product: ProductDocument,
  profile: Pick<VisitorProfile, "role" | "interests" | "lookingFor">,
): string | undefined {
  const code = product.code;
  const interests = profile.interests ?? [];
  const roleLabel = getRoleLabel(profile.role);

  if (validationFocused(profile) && code === "cIV") {
    return "Explore URS generation, IQ/OQ/PQ execution, and live requirements traceability for your validation programs.";
  }
  if (validationFocused(profile) && code === "cIGA") {
    return "Explore GxP audit preparation and evidence management that complements validation documentation workflows.";
  }
  if (validationFocused(profile) && (code === "cEMS" || code === "cTM")) {
    return "Further exploration: environmental or thermal monitoring where it supports qualified systems—not a core validation deliverable.";
  }

  if (complianceFocused(profile) && !validationFocused(profile) && code === "cIGA") {
    return "Explore intelligent GxP audit readiness, risk scoring, and compliance evidence aligned to your quality focus.";
  }
  if (interests.includes("monitoring") && code === "cEMS") {
    return "Explore continuous environmental monitoring, excursions, and audit-defensible records for controlled spaces.";
  }
  if (interests.includes("monitoring") && code === "cTM") {
    return "Explore temperature mapping and excursion analysis for warehouses and controlled environments.";
  }
  if (interests.includes("compliance") && code === "cIGA") {
    return "Explore audit analytics, CAPA evidence, and compliance visibility for regulated operations.";
  }
  if (interests.includes("cost") && code === "cPdM") {
    return "Explore predictive maintenance signals that may reduce unplanned downtime alongside quality release decisions.";
  }

  if (profile.role === "it" && code === "cIV") {
    return "Explore continuous qualification, regression evidence, and controlled releases for validated digital systems.";
  }

  if (roleLabel && isPersonalizedRole(profile.role) && product.shortValue) {
    return `Explore ${product.shortValue} in ways that may support ${roleLabel.toLowerCase()} priorities and your selected interests.`;
  }

  return undefined;
}

export function profileGroundedProductBlurb(
  product: ProductDocument,
  profile: Pick<VisitorProfile, "role" | "interests" | "lookingFor">,
): string | undefined {
  const why = profileGroundedProductWhy(product, profile);
  if (!why) return undefined;
  return clampWords(why.replace(/^Explore\s+/i, ""), 22);
}

export function mergeProfileProductBlurbs(
  blurbs: Record<string, string>,
  products: ProductDocument[],
  profile: VisitorProfile,
  productIds?: string[],
): Record<string, string> {
  const ids = productIds ?? Object.keys(blurbs);
  const byId = new Map(products.map((p) => [p._id, p]));
  const out = { ...blurbs };
  for (const id of ids) {
    const product = byId.get(id);
    if (!product) continue;
    const grounded = profileGroundedProductBlurb(product, profile);
    if (grounded) out[id] = grounded;
  }
  return out;
}

export function scrubSignalCopyForProfile(
  text: string,
  profile: Pick<VisitorProfile, "interests" | "role">,
): string {
  if (!text.trim()) return text;
  if (!validationFocused(profile) && !complianceFocused(profile)) return text;
  if (!isSignalAnchoredCopy(text) && !isMixedValidationMonitoringCopy(text, profile)) {
    return text;
  }
  return "";
}