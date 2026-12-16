import type { VisitorProfile } from "@/sanity/types";
import type { ContentAtom } from "@/lib/content-library";
import { getRoleLabel, isPersonalizedRole } from "@/lib/roles";

const COMPLIANCE_INTERESTS = new Set(["compliance", "validation"]);
const COMPLIANCE_TEXT =
  /\b(compliance|audit|gxp|quality|regulatory|validation|data integrity|inspection|capa)\b/i;
const MAINTENANCE_TEXT =
  /\b(predictive maintenance|uptime|spare parts|equipment reliability|maintenance)\b/i;

export function complianceFocused(profile: VisitorProfile): boolean {
  const interests = profile.interests ?? [];
  const validationOnly =
    interests.includes("validation") &&
    !interests.includes("compliance") &&
    interests.length <= 2;

  if (profile.role === "validation_eng" && validationOnly) return false;

  if (interests.some((i) => COMPLIANCE_INTERESTS.has(i))) return true;
  const blob = `${profile.lookingFor ?? ""} ${profile.recentFocus ?? ""}`.toLowerCase();
  if (/compliance|audit|gxp|regulatory|quality system|data integrity/.test(blob)) {
    return true;
  }
  if (profile.role === "quality") return true;
  if (profile.role === "validation_eng" && interests.includes("compliance")) return true;
  return false;
}

export function validationFocused(profile: VisitorProfile): boolean {
  const interests = profile.interests ?? [];
  if (interests.includes("validation")) return true;
  if (profile.role === "validation_eng") return true;
  return false;
}

export function jointVisitorSummary(profile: VisitorProfile): string {
  const roleLabel = getRoleLabel(profile.role);
  const interests = profile.interests?.length
    ? profile.interests.join(", ")
    : "none selected";
  const focus =
    profile.lookingFor?.trim() ||
    profile.recentFocus?.trim() ||
    "not specified";
  return [
    `Role: ${roleLabel ?? profile.role ?? "unknown"}`,
    `Interests: ${interests}`,
    `Industry: ${profile.industry ?? "not specified"}`,
    `Primary focus: ${focus}`,
    complianceFocused(profile)
      ? "Emphasis: compliance, audit readiness, validation evidence (NOT equipment maintenance unless visitor asked)."
      : "Emphasis: align to role and interests together.",
  ].join("\n");
}

export function buildJointVisitorGuidanceForPrompt(profile: VisitorProfile): string {
  const compliance = complianceFocused(profile);
  return [
    "VISITOR PRIORITIES (role AND interests together — never optimize for role alone):",
    jointVisitorSummary(profile),
    "",
    compliance
      ? [
          "This visitor is compliance-oriented.",
          "Prioritize cIGA, cIV, and validation/GxP atoms for FAQs, benefits, ROI, stats, and CTAs.",
          "De-emphasize predictive maintenance and uptime-only messaging unless the visitor selected cost/uptime interests.",
          "Section headings must differ by section — do not reuse the same subheading across hero, products, and ROI.",
        ].join("\n")
      : "Balance role priorities with every selected interest tag when picking atoms and writing headings.",
    "",
    "Company research is background only: use it to choose emphasis, never as proof the visitor's employer needs a product.",
  ].join("\n");
}

export function scoreAtomForVisitor(atom: ContentAtom, profile: VisitorProfile): number {
  let score = atom.locked ? 1 : 0;

  if (profile.role && atom.roles?.includes(profile.role)) score += 4;
  for (const i of profile.interests ?? []) {
    if (atom.interests?.includes(i)) score += 3;
  }
  if (profile.industry && atom.industries?.includes(profile.industry)) score += 2;

  const text = atom.text.toLowerCase();
  for (const i of profile.interests ?? []) {
    if (text.includes(i)) score += 1;
  }

  if (complianceFocused(profile)) {
    if (COMPLIANCE_TEXT.test(atom.text)) score += 4;
    if (MAINTENANCE_TEXT.test(atom.text) && !profile.interests?.includes("cost")) {
      score -= 3;
    }
  }

  if (!atom.roles?.length && !atom.interests?.length && !atom.industries?.length) {
    score += 1;
  }

  return score;
}

export function atomEligibleForVisitor(
  atom: ContentAtom,
  profile: VisitorProfile,
): boolean {
  const roleOk =
    !atom.roles?.length ||
    (profile.role && atom.roles.includes(profile.role)) ||
    (complianceFocused(profile) && COMPLIANCE_TEXT.test(atom.text));
  const interestOk =
    !atom.interests?.length ||
    profile.interests?.some((i) => atom.interests?.includes(i)) ||
    (complianceFocused(profile) && COMPLIANCE_TEXT.test(atom.text));
  const industryOk =
    !atom.industries?.length ||
    (profile.industry && atom.industries.includes(profile.industry));
  return Boolean(roleOk && interestOk && industryOk);
}

export function rankAtomsForProfile(
  atoms: ContentAtom[],
  profile: VisitorProfile,
): ContentAtom[] {
  const eligible = atoms.filter((a) => atomEligibleForVisitor(a, profile));
  const pool = eligible.length >= 12 ? eligible : atoms;
  return [...pool].sort(
    (a, b) => scoreAtomForVisitor(b, profile) - scoreAtomForVisitor(a, profile),
  );
}

export function personalizationScoringPayload(
  profile: VisitorProfile,
): VisitorProfile {
  const interests = [...(profile.interests ?? [])];
  if (complianceFocused(profile) && !interests.includes("compliance")) {
    interests.push("compliance");
  }
  if (
    complianceFocused(profile) &&
    !interests.includes("validation") &&
    isPersonalizedRole(profile.role)
  ) {
    interests.push("validation");
  }
  return { ...profile, interests };
}