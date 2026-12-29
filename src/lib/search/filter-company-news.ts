import type { CompanyNewsHit } from "@/lib/search/tavily";

const NEGATIVE_TOPIC =
  /\b(layoff|layoffs|recall|lawsuit|warning letter|fda 483|\b483\b|breach|bankruptcy|investigation|death|scandal)\b/i;

const BLOCKED_DOMAINS = new Set([
  "reddit.com",
  "twitter.com",
  "x.com",
  "facebook.com",
  "instagram.com",
  "tiktok.com",
  "pinterest.com",
  "quora.com",
  "medium.com",
]);

const MAJOR_NEWS_DOMAINS = new Set([
  "reuters.com",
  "bloomberg.com",
  "ft.com",
  "wsj.com",
  "cnbc.com",
  "businesswire.com",
  "prnewswire.com",
  "globenewswire.com",
  "fiercepharma.com",
  "biopharmadive.com",
]);

const PRESS_RELEASE_PATH = /press[- ]?release|newsroom|\/news\/|\/media\//i;

function normalizeCompanyTokens(company: string): string[] {
  return company
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

function mentionsCompany(
  company: string,
  domain: string | null | undefined,
  title: string,
  content: string,
): boolean {
  const blob = `${title} ${content}`.toLowerCase();
  const name = company.trim().toLowerCase();
  if (name.length >= 2 && blob.includes(name)) return true;

  const tokens = normalizeCompanyTokens(company);
  if (tokens.length >= 2 && tokens.every((t) => blob.includes(t))) return true;
  if (tokens.length === 1 && tokens[0]!.length >= 4 && blob.includes(tokens[0]!)) {
    return true;
  }

  if (domain) {
    const d = domain.toLowerCase().replace(/^www\./, "");
    const bare = d.split(".")[0];
    if (d.length >= 3 && blob.includes(d)) return true;
    if (bare && bare.length >= 4 && blob.includes(bare)) return true;
  }

  return false;
}

function isWithinTwelveMonths(publishedDate: string): boolean {
  if (!publishedDate.trim()) return false;
  const d = new Date(publishedDate);
  if (Number.isNaN(d.getTime())) return false;
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - 12);
  return d >= cutoff;
}

function isBlockedDomain(source: string): boolean {
  const host = source.toLowerCase();
  for (const blocked of BLOCKED_DOMAINS) {
    if (host === blocked || host.endsWith(`.${blocked}`)) return true;
  }
  return false;
}

function rankHit(
  hit: CompanyNewsHit,
  companyDomain: string | null | undefined,
): number {
  let score = 0;
  const host = hit.source.toLowerCase();
  if (companyDomain) {
    const d = companyDomain.toLowerCase().replace(/^www\./, "");
    if (host === d || host.endsWith(`.${d}`)) score += 50;
  }
  if (PRESS_RELEASE_PATH.test(hit.url) || PRESS_RELEASE_PATH.test(hit.title)) {
    score += 25;
  }
  if (MAJOR_NEWS_DOMAINS.has(host)) score += 15;
  return score;
}

function dedupeHits(hits: CompanyNewsHit[]): CompanyNewsHit[] {
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  const out: CompanyNewsHit[] = [];
  for (const hit of hits) {
    const urlKey = hit.url.replace(/\/$/, "").toLowerCase();
  const titleKey = hit.title.toLowerCase().slice(0, 120);
    if (seenUrl.has(urlKey) || seenTitle.has(titleKey)) continue;
    seenUrl.add(urlKey);
    seenTitle.add(titleKey);
    out.push(hit);
  }
  return out;
}

function filterBase(
  company: string,
  domain: string | null | undefined,
  hits: CompanyNewsHit[],
  options: { requireRecentDate: boolean },
): CompanyNewsHit[] {
  const filtered = hits.filter((hit) => {
    if (!hit.url?.trim()) return false;
    if (options.requireRecentDate && !isWithinTwelveMonths(hit.publishedDate)) {
      return false;
    }
    if (isBlockedDomain(hit.source)) return false;
    if (NEGATIVE_TOPIC.test(`${hit.title} ${hit.content}`)) return false;

    const onCompanySite =
      Boolean(domain) &&
      (hit.source.toLowerCase() === domain!.toLowerCase().replace(/^www\./, "") ||
        hit.source.toLowerCase().endsWith(`.${domain!.toLowerCase().replace(/^www\./, "")}`));

    if (onCompanySite) return true;
    if (!mentionsCompany(company, domain, hit.title, hit.content)) return false;
    return true;
  });

  return dedupeHits(
    [...filtered].sort((a, b) => rankHit(b, domain) - rankHit(a, domain)),
  );
}

export function filterCompanyNewsResults(
  company: string,
  domain: string | null | undefined,
  hits: CompanyNewsHit[],
): CompanyNewsHit[] {
  return filterBase(company, domain, hits, { requireRecentDate: true });
}

/** Company / industry context from general web results (allows undated pages such as About). */
export function filterCompanyContextResults(
  company: string,
  domain: string | null | undefined,
  hits: CompanyNewsHit[],
): CompanyNewsHit[] {
  return filterBase(company, domain, hits, { requireRecentDate: false });
}

export function sourceTextForUrl(
  hits: CompanyNewsHit[],
  url: string,
): string {
  const normalized = url.replace(/\/$/, "");
  const hit = hits.find(
    (h) => h.url === url || h.url.replace(/\/$/, "") === normalized,
  );
  return hit ? `${hit.title} ${hit.content}` : "";
}

export function headlineNumbersGrounded(
  headline: string,
  sourceText: string,
): boolean {
  const nums = headline.match(/\b\d[\d,.]*%?\b/g) ?? [];
  if (!nums.length) return true;
  const flat = sourceText.replace(/,/g, " ");
  return nums.every((n) => {
    const bare = n.replace(/,/g, "");
    return flat.includes(bare) || flat.includes(n);
  });
}