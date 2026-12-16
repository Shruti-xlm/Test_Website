import type { VisitorProfile } from "@/sanity/types";

export const VISITOR_ROLE_VALUES = [
  "quality",
  "validation_eng",
  "it",
  "lab_qc",
  "manufacturing",
  "exec",
] as const;

export type VisitorRoleValue = (typeof VISITOR_ROLE_VALUES)[number];
export type RoleSelectionValue = VisitorRoleValue | "other";

export interface RoleDefinition {
  value: VisitorRoleValue;
  label: string;
  /** Short priority themes for AI prompts */
  priorities: string;
}

export const ROLES: readonly RoleDefinition[] = [
  {
    value: "quality",
    label: "Quality Assurance / Compliance",
    priorities: "inspection readiness, audits, CAPA, data integrity",
  },
  {
    value: "validation_eng",
    label: "Validation / CSV Engineer",
    priorities: "URS, test scripts, IQ/OQ/PQ, traceability",
  },
  {
    value: "it",
    label: "IT / Digital Systems",
    priorities: "patches, upgrades, integrations, security",
  },
  {
    value: "lab_qc",
    label: "Lab / QC Operations",
    priorities: "environmental monitoring, temperature mapping, deviations",
  },
  {
    value: "manufacturing",
    label: "Manufacturing / Engineering",
    priorities: "uptime, predictive maintenance, automation",
  },
  {
    value: "exec",
    label: "Executive / Leadership",
    priorities: "ROI, cost, speed, risk",
  },
] as const;

export const OTHER_ROLE = {
  value: "other" as const,
  label: "Other / Just exploring",
};

/** Chat / fallback question options (matches Sanity seed). */
export const ROLE_CHAT_OPTIONS: { label: string; value: RoleSelectionValue }[] =
  [
    ...ROLES.map((r) => ({ label: r.label, value: r.value })),
    { label: OTHER_ROLE.label, value: OTHER_ROLE.value },
  ];

const roleByValue = new Map(ROLES.map((r) => [r.value, r]));

export function isVisitorRole(value?: string): value is VisitorRoleValue {
  return Boolean(
    value && VISITOR_ROLE_VALUES.includes(value as VisitorRoleValue),
  );
}

/** True when the visitor selected a concrete GxP role (not "other" / empty). */
export function isPersonalizedRole(
  role?: string,
): role is VisitorRoleValue {
  return isVisitorRole(role);
}

export function getRoleLabel(role?: string): string {
  if (!role?.trim()) return "";
  if (role === OTHER_ROLE.value) return OTHER_ROLE.label;
  return roleByValue.get(role as VisitorRoleValue)?.label ?? role;
}

export function getRoleDefinition(
  role: VisitorRoleValue,
): RoleDefinition | undefined {
  return roleByValue.get(role);
}

/** Narrative block for build-page and chat system prompts. */
export function buildRoleGuidanceForPrompt(profile: VisitorProfile): string {
  const role = profile.role?.trim();

  if (!isPersonalizedRole(role)) {
    return [
      'Visitor role is "other" or not specified.',
      "Use only sections and products marked isDefault (general site).",
      "Do not prefer role-tagged variants.",
    ].join(" ");
  }

  const def = getRoleDefinition(role);
  return [
    `Visitor role: ${def?.label ?? role} (${role}).`,
    `This role cares about: ${def?.priorities ?? "GxP automation"}.`,
    "Prefer sections/products tagged with this role; fall back to isDefault when needed.",
  ].join(" ");
}

/** All role lines for reference in AI prompts. */
export function formatAllRolesForPrompt(): string {
  return ROLES.map(
    (r) => `- ${r.value}: ${r.label} — priorities: ${r.priorities}`,
  ).join("\n");
}