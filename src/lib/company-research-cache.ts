import { createHash } from "crypto";
import type { CompanyResearchResult } from "@/lib/company-research-types";

const SUCCESS_TTL_MS = 24 * 60 * 60 * 1000;
const FAILURE_TTL_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 200;

type Entry = { value: CompanyResearchResult; expiresAt: number };

const store = new Map<string, Entry>();

function cacheKey(company: string, domain: string | null): string {
  const payload = {
    company: company.trim().toLowerCase(),
    domain: domain?.trim().toLowerCase() ?? "",
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

function ttlFor(value: CompanyResearchResult): number {
  return value.companyFound ? SUCCESS_TTL_MS : FAILURE_TTL_MS;
}

function evictIfNeeded() {
  if (store.size <= MAX_ENTRIES) return;
  const oldest = [...store.entries()].sort(
    (a, b) => a[1].expiresAt - b[1].expiresAt,
  )[0];
  if (oldest) store.delete(oldest[0]);
}

export function getCachedCompanyResearch(
  company: string,
  domain: string | null,
): CompanyResearchResult | null {
  const key = cacheKey(company, domain);
  const hit = store.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    store.delete(key);
    return null;
  }
  return hit.value;
}

export function setCachedCompanyResearch(
  company: string,
  domain: string | null,
  value: CompanyResearchResult,
): void {
  const key = cacheKey(company, domain);
  evictIfNeeded();
  store.set(key, { value, expiresAt: Date.now() + ttlFor(value) });
}