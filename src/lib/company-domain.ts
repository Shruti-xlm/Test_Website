const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "yahoo.co.uk",
  "icloud.com",
  "me.com",
  "mac.com",
  "proton.me",
  "protonmail.com",
  "aol.com",
]);

export function isFreeEmailDomain(domain: string): boolean {
  return FREE_EMAIL_DOMAINS.has(domain.trim().toLowerCase());
}

export function deriveCompanyDomainFromEmail(
  email?: string,
): string | null {
  const raw = email?.trim().toLowerCase();
  if (!raw || !raw.includes("@")) return null;
  const domain = raw.split("@")[1]?.replace(/^www\./, "");
  if (!domain || FREE_EMAIL_DOMAINS.has(domain)) return null;
  return domain;
}

/** Subdomains like its.jnj.com → jnj.com for enrichment and display fallbacks. */
export function corporateDomainFromWorkEmail(email?: string): string | null {
  const host = deriveCompanyDomainFromEmail(email);
  if (!host) return null;
  const parts = host.split(".").filter(Boolean);
  if (parts.length > 2) {
    const registrable = parts.slice(-2).join(".");
    if (!FREE_EMAIL_DOMAINS.has(registrable)) return registrable;
  }
  return host;
}

const KNOWN_COMPANY_BY_DOMAIN: Record<string, string> = {
  "jnj.com": "Johnson & Johnson",
};

/** Reject personal inboxes; require a plausible work address. */
export function validateWorkEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return "Work email is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return "Enter a valid email address.";
  const domain = trimmed.split("@")[1]?.toLowerCase();
  if (!domain || isFreeEmailDomain(domain)) {
    return "Use your work email (not Gmail, Yahoo, Outlook personal, iCloud, etc.).";
  }
  return null;
}

/** Demo label from domain stem (e.g. roche.com → Roche). Visitor can override on the card. */
export function inferCompanyLabelFromDomain(domain: string): string {
  const normalized = domain.trim().toLowerCase().replace(/^www\./, "");
  const registrable =
    normalized.split(".").length > 2
      ? normalized.split(".").slice(-2).join(".")
      : normalized;
  const known = KNOWN_COMPANY_BY_DOMAIN[registrable];
  if (known) return known;
  const stem = registrable.split(".")[0]?.replace(/-/g, " ") ?? registrable;
  if (!stem) return domain;
  return stem.charAt(0).toUpperCase() + stem.slice(1);
}