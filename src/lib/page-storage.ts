import type { PersonalizedContent, VisitorProfile } from "@/sanity/types";
import { PAGE_STORAGE_VERSION, STORAGE_KEYS } from "@/sanity/types";
import { containsLegacyBrand, scrubLegacyBrandJson } from "@/lib/cms-sanitize";
import { stripEmailFromProfile } from "@/lib/profile-storage";
import { clearWizardSession } from "@/lib/visitor-wizard-storage";

export type StoredPageState = Omit<PersonalizedContent, "greeting"> & {
  greeting: PersonalizedContent["greeting"];
};

export function clearStoredPageState(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEYS.profile);
  localStorage.removeItem(STORAGE_KEYS.pageState);
  localStorage.removeItem(STORAGE_KEYS.pageStateVersion);
}

export function readStoredPageState(): StoredPageState | null {
  if (typeof window === "undefined") return null;

  const version = localStorage.getItem(STORAGE_KEYS.pageStateVersion);
  const rawPage = localStorage.getItem(STORAGE_KEYS.pageState);

  if (!rawPage) return null;

  if (version !== String(PAGE_STORAGE_VERSION) || containsLegacyBrand(rawPage)) {
    clearStoredPageState();
    return null;
  }

  try {
    return scrubLegacyBrandJson(JSON.parse(rawPage) as StoredPageState);
  } catch {
    clearStoredPageState();
    return null;
  }
}

export function readStoredProfile(): VisitorProfile | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEYS.profile);
  if (!raw || containsLegacyBrand(raw)) return null;
  try {
    return scrubLegacyBrandJson(JSON.parse(raw) as VisitorProfile);
  } catch {
    return null;
  }
}

export function writeStoredPageState(
  page: StoredPageState,
  profile: VisitorProfile,
): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.pageStateVersion, String(PAGE_STORAGE_VERSION));
  localStorage.setItem(STORAGE_KEYS.pageState, JSON.stringify(page));
  localStorage.setItem(
    STORAGE_KEYS.profile,
    JSON.stringify(stripEmailFromProfile(profile)),
  );
}