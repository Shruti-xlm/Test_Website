import type { SupabaseClient } from "@supabase/supabase-js";
import type { CompanyResearchResult, VisitorProfile } from "@/sanity/types";
import type { LeadRecord } from "@/lib/lead-store";
import { getSupabaseAdmin } from "@/lib/supabase-server";

type VisitorPatch = {
  email?: string;
  name?: string;
  company?: string;
  company_domain?: string;
  role?: string;
  interests?: string[];
  enrichment_source?: string;
  person_title?: string;
  apollo_person_name?: string;
  linkedin_url?: string;
  industry?: string;
  company_about?: string;
  crm_summary?: string;
  hubspot_metadata?: Record<string, string>;
  research_consent?: boolean;
  latest_stage?: string;
};

async function resolveVisitorId(
  supabase: SupabaseClient,
  visitorToken: string,
  email?: string,
): Promise<string | null> {
  const { data: byToken } = await supabase
    .from("visitors")
    .select("id")
    .eq("visitor_token", visitorToken)
    .maybeSingle();

  if (byToken?.id) return byToken.id;

  if (email) {
    const { data: byEmail } = await supabase
      .from("visitors")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (byEmail?.id) {
      await supabase
        .from("visitors")
        .update({ visitor_token: visitorToken })
        .eq("id", byEmail.id);
      return byEmail.id;
    }
  }

  const { data: inserted, error } = await supabase
    .from("visitors")
    .insert({ visitor_token: visitorToken })
    .select("id")
    .single();

  if (error || !inserted?.id) {
    console.error("supabase visitor insert failed", error?.message);
    return null;
  }
  return inserted.id;
}

function leadRecordToPatch(record: LeadRecord): VisitorPatch {
  return {
    email: record.email?.trim() || undefined,
    name: record.name?.trim() || undefined,
    company: record.company?.trim() || undefined,
    company_domain: record.companyDomain?.trim() || undefined,
    role: record.role?.trim() || undefined,
    interests: record.interests?.length ? record.interests : undefined,
    enrichment_source: record.enrichmentSource?.trim() || undefined,
    research_consent:
      typeof record.researchConsent === "boolean"
        ? record.researchConsent
        : undefined,
    latest_stage: record.stage,
  };
}

export async function persistLeadToSupabase(
  record: LeadRecord,
  visitorToken: string | null,
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const token = visitorToken?.trim();
  if (!supabase) return false;
  if (!token) {
    console.error("[Supabase] lead skipped: missing x-visitor-token from browser");
    return false;
  }

  const patch = leadRecordToPatch(record);
  const visitorId = await resolveVisitorId(
    supabase,
    token,
    patch.email,
  );
  if (!visitorId) return false;

  const { error: updateError } = await supabase
    .from("visitors")
    .update(patch)
    .eq("id", visitorId);

  if (updateError) {
    console.error("supabase visitor update failed", updateError.message);
    return false;
  }

  const { error: eventError } = await supabase.from("lead_events").insert({
    visitor_id: visitorId,
    visitor_token: token,
    stage: record.stage,
    payload: record,
    submitted_at: record.submittedAt,
  });

  if (eventError) {
    console.error("supabase lead_events insert failed", eventError.message);
    return false;
  }
  return true;
}

export async function persistEnrichmentToSupabase(input: {
  visitorToken: string | null;
  email: string;
  enrichment: {
    source: string;
    companyName: string;
    companyDomain: string;
    personTitle?: string;
    apolloPersonName?: string;
    linkedinUrl?: string;
    industry?: string;
    companyAbout?: string;
    crmSummary?: string;
    hubspotMetadata?: Record<string, string>;
  };
}): Promise<void> {
  const supabase = getSupabaseAdmin();
  const token = input.visitorToken?.trim();
  if (!supabase || !token) return;

  const email = input.email.trim().toLowerCase();
  const visitorId = await resolveVisitorId(supabase, token, email);
  if (!visitorId) return;

  const { error } = await supabase
    .from("visitors")
    .update({
      email,
      company: input.enrichment.companyName || undefined,
      company_domain: input.enrichment.companyDomain || undefined,
      enrichment_source: input.enrichment.source,
      person_title: input.enrichment.personTitle,
      apollo_person_name: input.enrichment.apolloPersonName,
      linkedin_url: input.enrichment.linkedinUrl,
      industry: input.enrichment.industry,
      company_about: input.enrichment.companyAbout,
      crm_summary: input.enrichment.crmSummary,
      hubspot_metadata: input.enrichment.hubspotMetadata ?? {},
    })
    .eq("id", visitorId);

  if (error) console.error("supabase enrichment update failed", error.message);
}

export async function persistCompanyResearchToSupabase(input: {
  visitorToken: string | null;
  email?: string;
  company: string;
  companyDomain?: string | null;
  research: CompanyResearchResult;
}): Promise<void> {
  const supabase = getSupabaseAdmin();
  const token = input.visitorToken?.trim();
  if (!supabase || !token) return;

  const visitorId = await resolveVisitorId(
    supabase,
    token,
    input.email?.trim(),
  );

  const { error } = await supabase.from("company_research_snapshots").insert({
    visitor_id: visitorId,
    visitor_token: token,
    email: input.email?.trim() || null,
    company: input.company.trim(),
    company_domain: input.companyDomain?.trim() || null,
    research: input.research,
  });

  if (error) {
    console.error("supabase company_research insert failed", error.message);
  }
}

export async function persistPersonalizedPageToSupabase(input: {
  visitorToken: string | null;
  email?: string;
  profile: VisitorProfile;
  companyResearch: CompanyResearchResult | null;
  featuredProducts: string[];
  sections: unknown;
}): Promise<void> {
  const supabase = getSupabaseAdmin();
  const token = input.visitorToken?.trim();
  if (!supabase || !token) return;

  const visitorId = await resolveVisitorId(
    supabase,
    token,
    input.email?.trim(),
  );

  const { error } = await supabase.from("personalized_pages").insert({
    visitor_id: visitorId,
    visitor_token: token,
    email: input.email?.trim() || null,
    profile: input.profile,
    company_research: input.companyResearch,
    featured_products: input.featuredProducts,
    sections: input.sections,
  });

  if (error) {
    console.error("supabase personalized_pages insert failed", error.message);
  }
}

/** Persist one text-chat turn (/api/chat) — user and assistant rows separately. */
export async function persistChatMessageToSupabase(input: {
  visitorToken: string | null;
  email?: string;
  role: "user" | "assistant";
  content: string;
  profileSnapshot?: VisitorProfile;
}): Promise<void> {
  const supabase = getSupabaseAdmin();
  const token = input.visitorToken?.trim();
  const content = input.content.trim();
  if (!supabase || !token || !content) return;

  const visitorId = await resolveVisitorId(
    supabase,
    token,
    input.email?.trim(),
  );

  const { error } = await supabase.from("chat_messages").insert({
    visitor_id: visitorId,
    visitor_token: token,
    email: input.email?.trim() || null,
    role: input.role,
    content,
    profile_snapshot: input.profileSnapshot ?? null,
  });

  if (error) {
    console.error("supabase chat_messages insert failed", error.message);
  }
}