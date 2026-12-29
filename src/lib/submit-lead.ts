import type { RoleSelectionValue } from "@/sanity/types";
import type { LeadStage } from "@/lib/lead-store";
import { withVisitorToken } from "@/lib/visitor-token";

export type LeadPayload = {
  stage: LeadStage;
  name?: string;
  email?: string;
  company?: string;
  companyDomain?: string;
  enrichmentSource?: string;
  researchConsent?: boolean;
  role?: RoleSelectionValue | string;
  interests?: string[];
};

export function submitLeadProgress(payload: LeadPayload): void {
  void fetch("/api/lead", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => undefined);
}