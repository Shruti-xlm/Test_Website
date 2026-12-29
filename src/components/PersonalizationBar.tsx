"use client";

import { usePersonalization } from "@/context/PersonalizationContext";
import { getRoleLabel } from "@/lib/roles";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

export function PersonalizationBar() {
  const { profile, isPersonalized, showGeneralSite } = usePersonalization();

  if (!isPersonalized || !profile) return null;

  const roleLabel = getRoleLabel(profile.role) ?? "your role";
  const company = profile.company?.trim();
  const visitorName = profile.name?.trim();

  return (
    <div className="border-b border-blue-200/50 bg-blue-50/90 text-body-sm text-ink-700">
      <Container className="flex flex-wrap items-center justify-between gap-3 py-2">
        <p>
          Personalized for{" "}
          {visitorName && company ? (
            <>
              <span className="font-semibold text-ink-950">{visitorName}</span>
              <span className="text-ink-600"> at </span>
              <span className="font-semibold text-ink-950">{company}</span>
            </>
          ) : company ? (
            <span className="font-semibold text-ink-950">{company}</span>
          ) : visitorName ? (
            <span className="font-semibold text-ink-950">{visitorName}</span>
          ) : (
            "your team"
          )}
          {!visitorName && !company ? (
            <>
              <span className="text-ink-600"> · </span>
              <span className="font-medium text-ink-700">{roleLabel}</span>
            </>
          ) : null}
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={showGeneralSite}>
          Show general site
        </Button>
      </Container>
    </div>
  );
}