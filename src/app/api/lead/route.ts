import { NextResponse } from "next/server";
import { validateWorkEmail } from "@/lib/company-domain";
import { appendLeadRecord, type LeadStage } from "@/lib/lead-store";
import { sanitizeProfileText } from "@/lib/visitor-context";
import { readVisitorTokenFromRequest } from "@/lib/visitor-token";
import { checkLeadRateLimit, recordLeadCall } from "@/lib/lead-rate-limit";

const STAGES = new Set<LeadStage>(["name", "identity", "preferences", "complete"]);

type LeadBody = {
  stage?: LeadStage;
  name?: string;
  email?: string;
  company?: string;
  companyDomain?: string;
  enrichmentSource?: string;
  researchConsent?: boolean;
  role?: string;
  interests?: string[];
};

export async function POST(req: Request) {
  let body: LeadBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const stage = body.stage;
  if (!stage || !STAGES.has(stage)) {
    return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
  }

  if (!checkLeadRateLimit(req)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  recordLeadCall(req);

  const email = body.email?.trim();
  if (stage !== "name" && email) {
    const emailErr = validateWorkEmail(email);
    if (emailErr) {
      return NextResponse.json({ error: emailErr }, { status: 400 });
    }
  }

  const record = {
    stage,
    submittedAt: new Date().toISOString(),
    name: body.name ? sanitizeProfileText(body.name) : undefined,
    email: email || undefined,
    company: body.company ? sanitizeProfileText(body.company) : undefined,
    companyDomain: body.companyDomain?.trim() || undefined,
    enrichmentSource: body.enrichmentSource?.trim() || undefined,
    researchConsent:
      typeof body.researchConsent === "boolean"
        ? body.researchConsent
        : undefined,
    role: body.role?.trim() || undefined,
    interests: Array.isArray(body.interests)
      ? body.interests.filter((i) => typeof i === "string" && i.trim())
      : undefined,
  };

  try {
    await appendLeadRecord(record);
  } catch (error) {
    console.error("lead append failed", error);
    return NextResponse.json({ error: "Could not save lead" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}