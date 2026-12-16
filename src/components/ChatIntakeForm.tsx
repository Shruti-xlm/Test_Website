"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { deriveCompanyDomainFromEmail } from "@/lib/company-domain";
import { isOptionalEmailValid, sanitizeProfileText } from "@/lib/visitor-context";
import type { VisitorProfile } from "@/sanity/types";

export function ChatIntakeForm({
  disabled,
  onIntakeSubmit,
}: {
  disabled?: boolean;
  onIntakeSubmit: (payload: {
    profile: VisitorProfile;
    researchAttempted: boolean;
    leadEmail?: string;
  }) => void;
}) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const companyTrimmed = company.trim();

  function buildProfile(trimmedEmail: string): VisitorProfile {
    return {
      name: sanitizeProfileText(name),
      company: sanitizeProfileText(company),
      companyDomain: deriveCompanyDomainFromEmail(trimmedEmail),
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (trimmedEmail && !isOptionalEmailValid(trimmedEmail)) {
      setError("Enter a valid work email or leave it blank.");
      return;
    }

    setBusy(true);
    const profile = buildProfile(trimmedEmail);
    const companyName = profile.company?.trim();
    const researchAttempted = Boolean(companyName && consent);

    if (trimmedEmail && consent) {
      void fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          company: profile.company,
          email: trimmedEmail,
        }),
      }).catch(() => undefined);
    }

    onIntakeSubmit({
      profile,
      researchAttempted,
      leadEmail: trimmedEmail && consent ? trimmedEmail : undefined,
    });
    setBusy(false);
  }

  function handleSkip() {
    if (busy || disabled) return;
    onIntakeSubmit({ profile: {}, researchAttempted: false });
  }

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <p className="text-caption font-semibold text-ink-600">About you (all optional)</p>
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Full name"
        aria-label="Full name"
        disabled={disabled || busy}
      />
      <Input
        value={company}
        onChange={(e) => setCompany(e.target.value)}
        placeholder="Company name"
        aria-label="Company name"
        disabled={disabled || busy}
      />
      <Input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Work email (optional)"
        aria-label="Work email"
        disabled={disabled || busy}
      />
      <label className="flex cursor-pointer items-start gap-2 text-caption text-ink-700">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 size-4 rounded-xs accent-primary"
          disabled={disabled || busy}
        />
        <span>
          We may use your company name to look up public news and personalize this
          experience. Optional contact only if you share email.
        </span>
      </label>
      {error ? (
        <p className="text-caption text-warning" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" className="min-w-0 flex-1" disabled={disabled || busy}>
          Continue
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="shrink-0"
          disabled={disabled || busy}
          onClick={handleSkip}
        >
          Skip
        </Button>
      </div>
      {companyTrimmed.length >= 2 && !consent ? (
        <p className="text-micro text-ink-500">
          Check the box to run a public news lookup for {companyTrimmed}.
        </p>
      ) : null}
    </form>
  );
}