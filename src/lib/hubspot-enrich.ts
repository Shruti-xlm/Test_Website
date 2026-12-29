import {
  corporateDomainFromWorkEmail,
  inferCompanyLabelFromDomain,
} from "@/lib/company-domain";
import type { WorkEmailEnrichment } from "@/lib/email-enrichment";

const HUBSPOT_BASE = "https://api.hubapi.com";

const CONTACT_PROPERTIES = [
  "firstname",
  "lastname",
  "email",
  "jobtitle",
  "company",
  "hs_linkedin_url",
  "industry",
  "lifecyclestage",
  "hs_lead_status",
  "website",
];

const COMPANY_PROPERTIES = [
  "name",
  "domain",
  "industry",
  "description",
  "numberofemployees",
  "city",
  "state",
  "country",
  "linkedin_company_page",
  "type",
  "annualrevenue",
];

type HubSpotSearchResponse = {
  total?: number;
  results?: {
    id: string;
    properties?: Record<string, string | null>;
  }[];
};

type HubSpotAssociations = {
  results?: { id: string; type: string }[];
};

function prop(
  properties: Record<string, string | null> | null | undefined,
  key: string,
): string | undefined {
  const v = properties?.[key];
  const t = typeof v === "string" ? v.trim() : "";
  return t || undefined;
}

function normalizeDomain(raw: string | undefined, email: string): string {
  const fromEmail = corporateDomainFromWorkEmail(email) ?? "";
  if (!raw?.trim()) return fromEmail;
  let d = raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "");
  d = d.split("/")[0] ?? d;
  return d || fromEmail;
}

function buildCrmSummary(parts: Record<string, string | undefined>): string {
  const lines: string[] = [];
  if (parts.personTitle) lines.push(`Role/title: ${parts.personTitle}`);
  if (parts.industry) lines.push(`Industry: ${parts.industry}`);
  if (parts.lifecycleStage) lines.push(`Lifecycle: ${parts.lifecycleStage}`);
  if (parts.leadStatus) lines.push(`Lead status: ${parts.leadStatus}`);
  if (parts.employeeCount) lines.push(`Company size: ${parts.employeeCount}`);
  if (parts.companyAbout) {
    lines.push(
      `Company: ${parts.companyAbout.slice(0, 320)}${parts.companyAbout.length > 320 ? "…" : ""}`,
    );
  }
  if (parts.location) lines.push(`Location: ${parts.location}`);
  return lines.join(" ");
}

async function hubspotFetch<T>(
  token: string,
  path: string,
  init?: RequestInit,
): Promise<T | null> {
  const res = await fetch(`${HUBSPOT_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    signal: init?.signal ?? AbortSignal.timeout(12_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    console.error("hubspot api error", res.status, path);
    return null;
  }
  return (await res.json()) as T;
}

async function searchCompanyByDomain(
  token: string,
  domain: string,
): Promise<Record<string, string | null> | null> {
  if (!domain) return null;
  const data = await hubspotFetch<HubSpotSearchResponse>(
    token,
    "/crm/v3/objects/companies/search",
    {
      method: "POST",
      body: JSON.stringify({
        filterGroups: [
          {
            filters: [
              {
                propertyName: "domain",
                operator: "EQ",
                value: domain,
              },
            ],
          },
        ],
        properties: COMPANY_PROPERTIES,
        limit: 1,
      }),
    },
  );
  return data?.results?.[0]?.properties ?? null;
}

async function getCompanyById(
  token: string,
  companyId: string,
): Promise<Record<string, string | null> | null> {
  const params = new URLSearchParams({
    properties: COMPANY_PROPERTIES.join(","),
  });
  const data = await hubspotFetch<{ properties?: Record<string, string | null> }>(
    token,
    `/crm/v3/objects/companies/${companyId}?${params}`,
  );
  return data?.properties ?? null;
}

async function primaryCompanyForContact(
  token: string,
  contactId: string,
): Promise<Record<string, string | null> | null> {
  const assoc = await hubspotFetch<HubSpotAssociations>(
    token,
    `/crm/v3/objects/contacts/${contactId}/associations/companies`,
  );
  const companyId = assoc?.results?.[0]?.id;
  if (!companyId) return null;
  return getCompanyById(token, companyId);
}

/**
 * Look up contact by email and associated company properties in HubSpot CRM.
 */
export async function enrichFromHubSpotByEmail(
  email: string,
  token: string,
): Promise<Omit<WorkEmailEnrichment, "source"> | null> {
  const search = await hubspotFetch<HubSpotSearchResponse>(
    token,
    "/crm/v3/objects/contacts/search",
    {
      method: "POST",
      body: JSON.stringify({
        filterGroups: [
          {
            filters: [
              {
                propertyName: "email",
                operator: "EQ",
                value: email,
              },
            ],
          },
        ],
        properties: CONTACT_PROPERTIES,
        limit: 1,
      }),
    },
  );

  const contact = search?.results?.[0];
  const contactProps = contact?.properties;
  let companyProps: Record<string, string | null> | null = null;

  if (contact?.id) {
    companyProps = await primaryCompanyForContact(token, contact.id);
  }

  const emailDomain = corporateDomainFromWorkEmail(email) ?? "";
  if (!companyProps && emailDomain) {
    companyProps = await searchCompanyByDomain(token, emailDomain);
  }

  const companyName =
    prop(companyProps, "name") ||
    prop(contactProps, "company") ||
    (emailDomain ? inferCompanyLabelFromDomain(emailDomain) : "");
  if (!companyName?.trim()) return null;

  const companyDomain = normalizeDomain(
    prop(companyProps, "domain") || prop(contactProps, "website"),
    email,
  );

  const first = prop(contactProps, "firstname");
  const last = prop(contactProps, "lastname");
  const personName = [first, last].filter(Boolean).join(" ").trim() || undefined;
  const personTitle = prop(contactProps, "jobtitle");
  const industry =
    prop(companyProps, "industry") || prop(contactProps, "industry");
  const companyAbout = prop(companyProps, "description");
  const linkedinUrl =
    prop(contactProps, "hs_linkedin_url") ||
    prop(companyProps, "linkedin_company_page");
  const employeeCount = prop(companyProps, "numberofemployees");
  const location = [
    prop(companyProps, "city"),
    prop(companyProps, "state"),
    prop(companyProps, "country"),
  ]
    .filter(Boolean)
    .join(", ");

  const metadata: Record<string, string> = {};
  if (prop(contactProps, "lifecyclestage")) {
    metadata.lifecycle_stage = prop(contactProps, "lifecyclestage")!;
  }
  if (prop(contactProps, "hs_lead_status")) {
    metadata.lead_status = prop(contactProps, "hs_lead_status")!;
  }
  if (employeeCount) metadata.employee_count = employeeCount;
  if (prop(companyProps, "type")) metadata.company_type = prop(companyProps, "type")!;
  if (linkedinUrl) metadata.linkedin_url = linkedinUrl;
  if (contact?.id) metadata.hubspot_contact_id = contact.id;

  const crmSummary = buildCrmSummary({
    personTitle,
    industry,
    lifecycleStage: prop(contactProps, "lifecyclestage"),
    leadStatus: prop(contactProps, "hs_lead_status"),
    employeeCount,
    companyAbout,
    location: location || undefined,
  });

  return {
    companyName: companyName.trim(),
    companyDomain,
    personTitle,
    personName,
    linkedinUrl,
    industry,
    companyAbout,
    crmSummary: crmSummary || undefined,
    metadata: Object.keys(metadata).length ? metadata : undefined,
  };
}