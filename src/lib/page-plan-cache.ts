import { createHash } from "crypto";
import type { PagePlan } from "@/lib/page-plan";
import type { VisitorProfile } from "@/sanity/types";

export type CachedPagePlan = {
  plan: PagePlan;
  atomIds: string[];
  expiresAt: number;
};

const TTL_MS = 24 * 60 * 60 * 1000;
const store = new Map<string, CachedPagePlan>();

export function profileCacheKey(profile: VisitorProfile): string {
  const payload = {
    role: profile.role ?? "",
    interests: [...(profile.interests ?? [])].sort(),
    industry: profile.industry ?? "",
    company: profile.company?.trim() ?? "",
    companyAbout: profile.companyAbout?.trim().slice(0, 240) ?? "",
    recentFocus: profile.recentFocus?.trim().slice(0, 240) ?? "",
    lookingFor: profile.lookingFor?.trim().slice(0, 240) ?? "",
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function getCachedPlan(key: string): CachedPagePlan | null {
  const hit = store.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    store.delete(key);
    return null;
  }
  return hit;
}

export function setCachedPlan(key: string, plan: PagePlan, atomIds: string[]) {
  store.set(key, {
    plan,
    atomIds,
    expiresAt: Date.now() + TTL_MS,
  });
}