import type { VisitorProfile } from "@/sanity/types";
import { STORAGE_KEYS } from "@/sanity/types";

/** Profile persisted in localStorage — never includes email. */
export function persistVisitorProfile(profile: VisitorProfile): void {
  if (typeof window === "undefined") return;
  const {
    email: _email,
    enrichmentSource: _source,
    ...safe
  } = profile as VisitorProfile & { email?: string };
  localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(safe));
}

export function stripEmailFromProfile(
  profile: VisitorProfile,
): VisitorProfile {
  const { email: _email, enrichmentSource: _source, ...rest } = profile as VisitorProfile & {
    email?: string;
  };
  return rest;
}