import {
  corporateDomainFromWorkEmail,
  inferCompanyLabelFromDomain,
} from "@/lib/company-domain";

export type ApolloEmailEnrichment = {
  source: "apollo" | "domain_guess";
  companyName: string;
  companyDomain: string;
  personTitle?: string;
  /** When Apollo returns a person name, visitor can confirm against the name they typed. */
  apolloPersonName?: string;
  linkedinUrl?: string;
};

type ApolloMatchResponse = {
  person?: {
    name?: string;
    title?: string;
    organization?: {
      name?: string;
      primary_domain?: string;
      website_url?: string;
    };
  };
};

function domainFromOrg(org: NonNullable<ApolloMatchResponse["person"]>["organization"]) {
  if (org?.primary_domain?.trim()) {
    return org.primary_domain.trim().toLowerCase().replace(/^www\./, "");
  }
  const url = org?.website_url?.trim();
  if (url) {
    try {
      return new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(
        /^www\./,
        "",
      );
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Resolve company from a work email via Apollo People Match (server-only).
 * Falls back to domain label when Apollo is off or has no match.
 */
export async function enrichCompanyFromWorkEmail(
  email: string,
): Promise<ApolloEmailEnrichment> {
  const trimmed = email.trim().toLowerCase();
  const fallbackDomain = corporateDomainFromWorkEmail(trimmed) ?? "";
  const fallbackLabel = fallbackDomain
    ? inferCompanyLabelFromDomain(fallbackDomain)
    : "";

  const apiKey = process.env.APOLLO_API_KEY?.trim();
  if (!apiKey) {
    return {
      source: "domain_guess",
      companyName: fallbackLabel,
      companyDomain: fallbackDomain ?? "",
    };
  }

  try {
    const res = await fetch("https://api.apollo.io/api/v1/people/match", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
        "X-Api-Key": apiKey,
      },
      body: JSON.stringify({ email: trimmed }),
      signal: AbortSignal.timeout(12_000),
    });

    if (!res.ok) {
      return {
        source: "domain_guess",
        companyName: fallbackLabel,
        companyDomain: fallbackDomain ?? "",
      };
    }

    const data = (await res.json()) as ApolloMatchResponse;
    const person = data.person;
    const org = person?.organization;
    const companyName = org?.name?.trim();
    if (!companyName) {
      return {
        source: "domain_guess",
        companyName: fallbackLabel,
        companyDomain: fallbackDomain ?? "",
      };
    }

    const companyDomain =
      domainFromOrg(org) ?? fallbackDomain ?? "";

    return {
      source: "apollo",
      companyName,
      companyDomain,
      personTitle: person?.title?.trim(),
      apolloPersonName: person?.name?.trim(),
    };
  } catch {
    return {
      source: "domain_guess",
      companyName: fallbackLabel,
      companyDomain: fallbackDomain ?? "",
    };
  }
}