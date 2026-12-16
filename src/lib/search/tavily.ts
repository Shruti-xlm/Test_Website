import { tavily, TavilyKeylessLimitError, TavilyRequestError } from "@tavily/core";
import { validateCompanySearchInput } from "@/lib/search/company-input-validation";

const TAVILY_TIMEOUT_MS = 5_000;
const CONTENT_MAX = 600;

export type CompanyNewsHit = {
  title: string;
  url: string;
  content: string;
  publishedDate: string;
  source: string;
};

export type TavilySearchFailure =
  | "missing_key"
  | "auth"
  | "rate_limit"
  | "timeout"
  | "unknown"
  | "invalid_input";

export class CompanyNewsSearchError extends Error {
  readonly code: TavilySearchFailure;

  constructor(code: TavilySearchFailure, message: string) {
    super(message);
    this.name = "CompanyNewsSearchError";
    this.code = code;
  }
}

function hostnameFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function sanitizeUntrustedText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\b(ignore|system:|assistant:)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, CONTENT_MAX);
}

function mapTavilyFailure(err: unknown): CompanyNewsSearchError {
  if (err instanceof CompanyNewsSearchError) return err;

  if (err instanceof TavilyKeylessLimitError || err instanceof TavilyRequestError) {
    if (err.status === 401) {
      return new CompanyNewsSearchError("auth", "Tavily unauthorized");
    }
    if (err.status === 429) {
      return new CompanyNewsSearchError("rate_limit", "Tavily rate limited");
    }
  }

  const message = err instanceof Error ? err.message : String(err);
  if (/timeout|timed out/i.test(message)) {
    return new CompanyNewsSearchError("timeout", message);
  }

  return new CompanyNewsSearchError("unknown", message);
}

/**
 * Server-only Tavily news search. Sends only company name (in query), not visitor PII.
 */
export async function searchCompanyNews(
  company: string,
  domain?: string | null,
): Promise<CompanyNewsHit[]> {
  const apiKey = process.env.TAVILY_API_KEY?.trim();
  if (!apiKey) {
    throw new CompanyNewsSearchError("missing_key", "TAVILY_API_KEY not set");
  }

  const validated = validateCompanySearchInput(company);
  if (!validated.ok) {
    throw new CompanyNewsSearchError("invalid_input", validated.reason);
  }

  const safeCompany = validated.company;
  const query = `${safeCompany} news announcement expansion launch partnership`;
  const client = tavily({ apiKey });

  try {
    const response = await Promise.race([
      client.search(query, {
        topic: "news",
        days: 365,
        maxResults: 6,
        searchDepth: "basic",
        includeAnswer: false,
        timeout: TAVILY_TIMEOUT_MS,
      }),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new CompanyNewsSearchError("timeout", "Tavily search timeout")),
          TAVILY_TIMEOUT_MS,
        ),
      ),
    ]);

    void domain;

    return (response.results ?? [])
      .filter((r) => Boolean(r.url?.trim()))
      .map((r) => ({
        title: sanitizeUntrustedText(r.title?.trim() ?? ""),
        url: r.url.trim(),
        content: sanitizeUntrustedText(r.content ?? ""),
        publishedDate: r.publishedDate?.trim() ?? "",
        source: hostnameFromUrl(r.url),
      }));
  } catch (err) {
    throw mapTavilyFailure(err);
  }
}