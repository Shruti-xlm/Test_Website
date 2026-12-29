import type {
  CompanyResearchResult,
  ProductDocument,
  QuestionKey,
  VisitorProfile,
} from "@/sanity/types";
import { formatCompanyResearchForPrompt } from "@/lib/company-research-format";
import { buildPersonalizationContext } from "@/lib/personalization-context";
import { getRoleLabel } from "@/lib/roles";

export function hasCompanyContext(profile: VisitorProfile): boolean {
  return Boolean(profile.company?.trim());
}

/** Questions only shown when the visitor named a company. */
export function isQuestionActiveForProfile(
  key: QuestionKey | undefined,
  profile: VisitorProfile,
): boolean {
  if (key === "companyAbout" || key === "recentFocus") {
    return hasCompanyContext(profile);
  }
  return true;
}

export function buildVisitorContextForPrompt(profile: VisitorProfile): string {
  const roleLabel = getRoleLabel(profile.role);
  const lines: string[] = [];

  if (profile.name?.trim()) lines.push(`Visitor name: ${profile.name.trim()}`);
  if (profile.company?.trim()) lines.push(`Company: ${profile.company.trim()}`);
  if (profile.companyAbout?.trim()) {
    lines.push(`What the company does: ${profile.companyAbout.trim()}`);
  }
  if (profile.recentFocus?.trim()) {
    lines.push(`Recent initiative / current focus: ${profile.recentFocus.trim()}`);
  }
  if (profile.suggestedModules?.length) {
    lines.push(`Suggested xLM modules from research: ${profile.suggestedModules.join(", ")}`);
  }
  if (profile.industry) lines.push(`Industry: ${profile.industry}`);
  if (profile.lookingFor?.trim()) {
    lines.push(`Hoping to solve: ${profile.lookingFor.trim()}`);
  }
  if (profile.industry?.trim()) {
    lines.push(`Industry: ${profile.industry.trim()}`);
  }
  if (profile.companyAbout?.trim()) {
    lines.push(`Company context: ${profile.companyAbout.trim().slice(0, 280)}`);
  }
  if (profile.crmSummary?.trim()) {
    lines.push(`Context: ${profile.crmSummary.trim().slice(0, 320)}`);
  }
  if (profile.interests?.length) {
    lines.push(`Selected interests (use with role): ${profile.interests.join(", ")}`);
  }
  if (roleLabel) lines.push(`Role: ${roleLabel}`);

  if (!lines.length) {
    return "No optional visitor context (name/company/focus) was provided.";
  }

  return [
    "Visitor context (use for tone and module emphasis only; do not invent company facts):",
    ...lines,
    "",
    "Weight role and interests equally when choosing tone, FAQs, benefits, and CTAs.",
    "When company is named, use public research only as background — never as proof they need a product.",
    "When recentFocus or lookingFor is set, reflect that theme in FAQ and CTA copy.",
    "Do not mention email or store it in page copy.",
  ].join("\n");
}

export function buildChatSessionContextForPrompt(
  profile: VisitorProfile,
  companyResearch: CompanyResearchResult | null | undefined,
  products: ProductDocument[] = [],
): string {
  const ctx = buildPersonalizationContext(profile, companyResearch, products);
  return [
    buildVisitorContextForPrompt(profile),
    "",
    formatCompanyResearchForPrompt(companyResearch, ctx),
    "",
    "Do not repeat research summaries the visitor already saw in setup.",
    "Do not fabricate product capabilities, compliance claims, or customer logos.",
  ].join("\n");
}

export function sanitizeProfileText(value: string, max = 400): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isOptionalEmailValid(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  return EMAIL_RE.test(v);
}