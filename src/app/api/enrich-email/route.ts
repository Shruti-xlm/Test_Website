import { NextResponse } from "next/server";
import { enrichFromWorkEmail } from "@/lib/email-enrichment";
import { validateWorkEmail } from "@/lib/company-domain";
import { persistEnrichmentToSupabase } from "@/lib/supabase-visitors";
import { readVisitorTokenFromRequest } from "@/lib/visitor-token";
import { checkEnrichRateLimit, recordEnrichCall } from "@/lib/enrich-rate-limit";

export const maxDuration = 15;

/** Work-email enrichment: HubSpot CRM → Apollo → domain guess. */
export async function POST(req: Request) {
  let body: { email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = body.email?.trim() ?? "";
  const emailErr = validateWorkEmail(email);
  if (emailErr) {
    return NextResponse.json({ error: emailErr }, { status: 400 });
  }

  if (!checkEnrichRateLimit(req)) {
    return NextResponse.json(
      { error: "Too many lookup attempts. Try again later." },
      { status: 429 },
    );
  }
  recordEnrichCall(req);

  const enrichment = await enrichFromWorkEmail(email);

  void persistEnrichmentToSupabase({
    visitorToken: readVisitorTokenFromRequest(req),
    email,
    enrichment: {
      source: enrichment.source,
      companyName: enrichment.companyName,
      companyDomain: enrichment.companyDomain,
      personTitle: enrichment.personTitle,
      apolloPersonName: enrichment.personName,
      linkedinUrl: enrichment.linkedinUrl,
      industry: enrichment.industry,
      companyAbout: enrichment.companyAbout,
      crmSummary: enrichment.crmSummary,
      hubspotMetadata: enrichment.metadata,
    },
  });

  /** Visitor-facing API — omit vendor/source flags (HubSpot/Apollo stay server-side). */
  return NextResponse.json({
    companyName: enrichment.companyName,
    companyDomain: enrichment.companyDomain,
    personTitle: enrichment.personTitle,
    personName: enrichment.personName,
    industry: enrichment.industry,
    companyAbout: enrichment.companyAbout,
    crmSummary: enrichment.crmSummary,
  });
}