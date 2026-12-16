import type {
  AiGreeting,
  CompanyResearchResult,
  VisitorProfile,
} from "@/sanity/types";
import { getRoleLabel, isPersonalizedRole } from "@/lib/roles";
import { validateOpportunityMessage } from "@/lib/validate-personalization-content";
import { complianceFocused, validationFocused } from "@/lib/visitor-priorities";
function clampWords(text: string, max: number): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .join(" ");
}

const ROLE_BULLETS: Record<string, string[]> = {
  quality: [
    "Streamlined validation workflows",
    "Improved compliance visibility",
    "GxP-ready documentation",
  ],
  validation_eng: [
    "URS-to-test traceability",
    "Faster IQ/OQ/PQ cycles",
    "GxP-ready validation documentation",
  ],
  it: [
    "Controlled change and release validation",
    "Integration-ready compliance workflows",
    "Audit trails for digital systems",
  ],
  lab_qc: [
    "Continuous environmental monitoring",
    "Temperature mapping and excursions",
    "QC deviation visibility",
  ],
  manufacturing: [
    "Equipment validation at scale",
    "Environmental monitoring in production",
    "Predictive maintenance visibility",
  ],
  exec: [
    "Faster validation cycles",
    "Lower compliance risk exposure",
    "Evidence-ready operations",
  ],
};

const ROLE_HEADLINE: Record<string, string> = {
  quality: "Continuous Intelligence for Quality Operations",
  validation_eng: "Continuous Intelligence for Validation Teams",
  it: "Continuous Intelligence for Digital Quality Systems",
  lab_qc: "Continuous Intelligence for Lab & QC Operations",
  manufacturing: "Continuous Intelligence for Manufacturing Operations",
  exec: "Continuous Intelligence for Regulated Operations",
};

export function isValidExternalUrl(url: string | undefined | null): boolean {
  if (!url?.trim()) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function publisherFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Source";
  }
}

export function heroVisitorGreeting(profile: VisitorProfile | null | undefined): string | null {
  const name = profile?.name?.trim();
  if (!name) return null;
  return `Hello, ${name.split(/\s+/)[0]}.`;
}

export function enhanceHeroGreeting(
  greeting: AiGreeting,
  profile: VisitorProfile | null | undefined,
  research: CompanyResearchResult | null | undefined,
): AiGreeting {
  const role = profile?.role && isPersonalizedRole(profile.role) ? profile.role : undefined;
  const headline =
    greeting.headline?.trim() ||
    (role ? ROLE_HEADLINE[role] : undefined) ||
    "Smarter compliance starts with continuous intelligence.";

  let intro =
    greeting.intro?.trim() ||
    (role === "validation_eng" || (profile && validationFocused(profile))
      ? "Explore automated validation documentation, test execution, and continuous traceability for regulated systems."
      : role
        ? `Explore solutions designed to strengthen validation workflows, improve compliance visibility, and support ${getRoleLabel(role)?.toLowerCase()} priorities.`
        : "Explore continuous validation, environmental monitoring, and GxP-ready intelligence for regulated teams.");

  const name = profile?.name?.trim();
  if (name) {
    const lower = intro.toLowerCase();
    if (lower.startsWith(name.toLowerCase() + ",")) {
      intro = intro.slice(name.length + 1).trim();
    }
  }

  const opportunity =
    research?.insight?.researchStatus === "verified"
      ? validateOpportunityMessage(
          research.insight.opportunityMessage ||
            research.insight.implication ||
            research.opener ||
            "",
        )
      : "";
  if (opportunity) {
    const key = opportunity.toLowerCase().slice(0, 40);
    const introLower = intro.toLowerCase();
    if (!introLower.includes(key) && !introLower.includes("explore intelligent solutions")) {
      intro = `${intro} ${opportunity}`.trim();
    }
  }

  const focus = profile?.lookingFor?.trim() || profile?.recentFocus?.trim();
  if (focus && !intro.toLowerCase().includes(focus.toLowerCase().slice(0, 20))) {
    intro = `${intro} Prioritizing ${focus}.`.trim();
  }

  return {
    headline: clampWords(headline, 12),
    intro: clampWords(intro, 38),
  };
}

export function heroSupportingBullets(
  profile: VisitorProfile | null | undefined,
  sectionBullets?: string[],
): string[] {
  const fromSection = (sectionBullets ?? [])
    .map((b) => b?.trim())
    .filter((b): b is string => Boolean(b && b.length > 2));
  if (fromSection.length >= 2) {
    return [...new Set(fromSection)].slice(0, 3);
  }
  const role = profile?.role;
  if (profile && validationFocused(profile) && ROLE_BULLETS.validation_eng) {
    return ROLE_BULLETS.validation_eng.slice(0, 3);
  }
  if (profile && complianceFocused(profile) && ROLE_BULLETS.quality) {
    return ROLE_BULLETS.quality.slice(0, 3);
  }
  if (role && isPersonalizedRole(role) && ROLE_BULLETS[role]) {
    return ROLE_BULLETS[role]!.slice(0, 3);
  }
  return ["Inspection-ready validation", "Continuous monitoring", "Audit-ready evidence"];
}