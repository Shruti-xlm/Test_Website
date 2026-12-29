import {
  corporateDomainFromWorkEmail,
  inferCompanyLabelFromDomain,
} from "@/lib/company-domain";
import { enrichCompanyFromWorkEmail } from "@/lib/apollo-enrich";
import { enrichFromHubSpotByEmail } from "@/lib/hubspot-enrich";

export type EnrichmentSource = "hubspot" | "apollo" | "domain_guess";

/** Normalized enrichment from work email (HubSpot → Apollo → domain guess). */
export type WorkEmailEnrichment = {
  source: EnrichmentSource;
  companyName: string;
  companyDomain: string;
  personTitle?: string;
  personName?: string;
  linkedinUrl?: string;
  industry?: string;
  companyAbout?: string;
  /** Short narrative for AI / Tavus (CRM + firmographics). */
  crmSummary?: string;
  metadata?: Record<string, string>;
};

function domainFallback(email: string): Pick<
  WorkEmailEnrichment,
  "companyName" | "companyDomain" | "source"
> {
  const trimmed = email.trim().toLowerCase();
  const fallbackDomain = corporateDomainFromWorkEmail(trimmed) ?? "";
  const fallbackLabel = fallbackDomain
    ? inferCompanyLabelFromDomain(fallbackDomain)
    : "";
  return {
    source: "domain_guess",
    companyName: fallbackLabel,
    companyDomain: fallbackDomain,
  };
}

/**
 * Enrich visitor from work email: HubSpot CRM first, then Apollo, then domain label.
 */
export async function enrichFromWorkEmail(
  email: string,
): Promise<WorkEmailEnrichment> {
  const trimmed = email.trim().toLowerCase();
  const fallback = domainFallback(trimmed);

  const hubspotToken = process.env.HUBSPOT_ACCESS_TOKEN?.trim();
  if (hubspotToken) {
    try {
      const hs = await enrichFromHubSpotByEmail(trimmed, hubspotToken);
      if (hs?.companyName?.trim()) {
        return { ...fallback, ...hs, source: "hubspot" };
      }
    } catch (err) {
      console.error("hubspot enrich failed", err);
    }
  }

  const apollo = await enrichCompanyFromWorkEmail(trimmed);
  if (apollo.source === "apollo" && apollo.companyName?.trim()) {
    return {
      source: "apollo",
      companyName: apollo.companyName,
      companyDomain: apollo.companyDomain,
      personTitle: apollo.personTitle,
      personName: apollo.apolloPersonName,
      linkedinUrl: apollo.linkedinUrl,
      crmSummary: [
        apollo.personTitle && `Title: ${apollo.personTitle}`,
        apollo.apolloPersonName && `Name on file: ${apollo.apolloPersonName}`,
      ]
        .filter(Boolean)
        .join(". "),
      metadata: apollo.linkedinUrl
        ? { linkedin_url: apollo.linkedinUrl }
        : undefined,
    };
  }

  return fallback;
}

export function enrichmentFlags() {
  return {
    hubspotConfigured: Boolean(process.env.HUBSPOT_ACCESS_TOKEN?.trim()),
    apolloConfigured: Boolean(process.env.APOLLO_API_KEY?.trim()),
  };
}