import { mkdir, appendFile } from "fs/promises";
import path from "path";
import { persistLeadToSupabase } from "@/lib/supabase-visitors";
import { isSupabaseLeadStorageEnabled } from "@/lib/supabase-server";

export type LeadStage = "name" | "identity" | "preferences" | "complete";

export type LeadRecord = {
  stage: LeadStage;
  submittedAt: string;
  name?: string;
  email?: string;
  company?: string;
  companyDomain?: string;
  enrichmentSource?: string;
  researchConsent?: boolean;
  role?: string;
  interests?: string[];
};

function leadsFilePath(): string {
  return path.join(process.cwd(), "data", "leads.jsonl");
}

async function appendLeadRecordToFile(record: LeadRecord): Promise<void> {
  const dir = path.dirname(leadsFilePath());
  await mkdir(dir, { recursive: true });
  const line = `${JSON.stringify(record)}\n`;
  await appendFile(leadsFilePath(), line, "utf8");
}

/**
 * Save wizard/lead progress: Supabase when configured, else data/leads.jsonl.
 */
export async function appendLeadRecord(
  record: LeadRecord,
  visitorToken?: string | null,
): Promise<void> {
  if (isSupabaseLeadStorageEnabled()) {
    const saved = await persistLeadToSupabase(record, visitorToken ?? null);
    if (saved) return;
    console.error(
      "[Supabase] lead write failed — saving copy to data/leads.jsonl",
    );
  }
  await appendLeadRecordToFile(record);
}