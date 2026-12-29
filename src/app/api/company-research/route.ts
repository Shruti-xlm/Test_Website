import { NextResponse } from "next/server";
import { runCompanyResearch } from "@/lib/company-research";
import { validateCompanySearchInput } from "@/lib/search/company-input-validation";
import { isResearchEnabled } from "@/lib/research-flags";
import {
  checkResearchRateLimit,
  recordResearchCall,
} from "@/lib/research-rate-limit";
import { SEARCH_UNAVAILABLE_RESEARCH } from "@/lib/company-research-shared";
import type { VisitorProfile } from "@/sanity/types";
import { persistCompanyResearchToSupabase } from "@/lib/supabase-visitors";
import { readVisitorTokenFromRequest } from "@/lib/visitor-token";

export const maxDuration = 30;

export async function POST(req: Request) {
  if (!isResearchEnabled()) {
    return NextResponse.json({
      ...SEARCH_UNAVAILABLE_RESEARCH,
      reason: "disabled",
    });
  }

  const rate = checkResearchRateLimit(req);
  if (!rate.allowed) {
    return NextResponse.json({
      ...SEARCH_UNAVAILABLE_RESEARCH,
      reason: "rate_limited",
    });
  }

  let body: {
    company?: string;
    companyDomain?: string | null;
    role?: VisitorProfile["role"];
    interests?: string[];
    visitorName?: string;
    email?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const validated = validateCompanySearchInput(body.company ?? "");
  if (!validated.ok) {
    return NextResponse.json({ error: validated.reason }, { status: 400 });
  }

  recordResearchCall(req);

  const result = await runCompanyResearch({
    company: validated.company,
    companyDomain: body.companyDomain ?? null,
    visitorName: body.visitorName?.trim(),
    profileHints: {
      role: body.role,
      interests: body.interests,
    },
  });

  void persistCompanyResearchToSupabase({
    visitorToken: readVisitorTokenFromRequest(req),
    email: body.email?.trim(),
    company: validated.company,
    companyDomain: body.companyDomain ?? null,
    research: result,
  });

  return NextResponse.json(result);
}