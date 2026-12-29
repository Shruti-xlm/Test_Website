import type { RoleSelectionValue, VisitorProfile } from "@/sanity/types";

const WIZARD_SESSION_KEY = "xlm-wizard-session";

export type WizardSessionSnapshot = {
  name: string;
  email: string;
  company: string;
  companyDomain?: string;
  enrichmentSource?: "hubspot" | "apollo" | "domain_guess";
  researchConsent: boolean;
  role?: RoleSelectionValue;
  interests: string[];
  updatedAt: string;
};

export function readWizardSession(): WizardSessionSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(WIZARD_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WizardSessionSnapshot;
  } catch {
    return null;
  }
}

export function writeWizardSession(
  patch: Partial<WizardSessionSnapshot>,
): WizardSessionSnapshot {
  const prev = readWizardSession();
  const next: WizardSessionSnapshot = {
    name: patch.name ?? prev?.name ?? "",
    email: patch.email ?? prev?.email ?? "",
    company: patch.company ?? prev?.company ?? "",
    companyDomain: patch.companyDomain ?? prev?.companyDomain,
    enrichmentSource: patch.enrichmentSource ?? prev?.enrichmentSource,
    researchConsent: patch.researchConsent ?? prev?.researchConsent ?? true,
    role: patch.role ?? prev?.role,
    interests: patch.interests ?? prev?.interests ?? [],
    updatedAt: new Date().toISOString(),
  };
  sessionStorage.setItem(WIZARD_SESSION_KEY, JSON.stringify(next));
  return next;
}

export function clearWizardSession(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(WIZARD_SESSION_KEY);
}

/** Merge wizard fields into a profile for localStorage (email stays in session only). */
export function profileFromWizard(
  profile: VisitorProfile,
  session?: WizardSessionSnapshot | null,
): VisitorProfile {
  const s = session ?? readWizardSession();
  if (!s) return profile;
  return {
    ...profile,
    name: profile.name?.trim() ? profile.name : s.name || undefined,
    company: profile.company?.trim() ? profile.company : s.company || undefined,
    companyDomain: profile.companyDomain ?? s.companyDomain,
    role: profile.role ?? s.role,
    interests: profile.interests?.length ? profile.interests : s.interests,
  };
}