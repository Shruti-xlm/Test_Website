const INJECTION =
  /\b(ignore (all|previous)|system:|assistant:|<\/?script|javascript:)\b/i;

const PROFANE_OR_TEST =
  /\b(fuck|shit|test company|asdf|xxx+|lorem ipsum)\b/i;

export type CompanyValidationResult =
  | { ok: true; company: string }
  | { ok: false; reason: string };

export function validateCompanySearchInput(
  raw: string,
): CompanyValidationResult {
  let company = raw
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[<>{}[\]\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (company.length < 2) {
    return { ok: false, reason: "company_too_short" };
  }
  if (company.length > 80) {
    company = company.slice(0, 80).trim();
  }
  if (INJECTION.test(company)) {
    return { ok: false, reason: "invalid_input" };
  }
  if (PROFANE_OR_TEST.test(company)) {
    return { ok: false, reason: "invalid_input" };
  }
  return { ok: true, company };
}