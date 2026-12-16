import type { ProductDocument, VisitorProfile } from "@/sanity/types";
import { isPersonalizedRole } from "@/lib/roles";

const INTEREST_PRODUCT: Record<string, string> = {
  validation: "cIV",
  monitoring: "cEMS",
  compliance: "cIGA",
  cost: "cPdM",
};

function pickProducts(
  profile: Partial<VisitorProfile>,
  products: ProductDocument[],
  max: number,
): ProductDocument[] {
  const byCode = new Map(
    products.filter((p) => p.code).map((p) => [p.code!.toLowerCase(), p]),
  );
  const picked: ProductDocument[] = [];
  const seen = new Set<string>();

  const addCode = (code: string) => {
    const p = byCode.get(code.toLowerCase());
    if (p && !seen.has(p._id)) {
      seen.add(p._id);
      picked.push(p);
    }
  };

  for (const interest of profile.interests ?? []) {
    const code = INTEREST_PRODUCT[interest];
    if (code) addCode(code);
    if (picked.length >= max) return picked;
  }

  if (profile.role && isPersonalizedRole(profile.role)) {
    const roleCodes =
      profile.role === "lab_qc"
        ? ["cEMS", "cTM"]
        : profile.role === "quality"
          ? ["cIGA", "cIV"]
          : ["cIV", "cEMS"];
    for (const c of roleCodes) {
      addCode(c);
      if (picked.length >= max) break;
    }
  }

  for (const p of products) {
    if (!seen.has(p._id)) {
      seen.add(p._id);
      picked.push(p);
    }
    if (picked.length >= max) break;
  }

  return picked.slice(0, max);
}

/** One non-product teaser (stat/article) while research is still pending. */
export function buildNonProductResearchTeaser(
  sections: import("@/sanity/types").SectionDocument[] | undefined,
): string | null {
  const articles =
    sections?.find((s) => s.kind === "insights")?.articles ?? [];
  const first = articles[0];
  if (first?.title) {
    return `While I finish checking public news, our insight “${first.title}” is worth a bookmark for teams in your space.`;
  }
  return "While I finish checking public news, many teams in regulated manufacturing skim the ROI benchmarks on this site.";
}

/** Max 3 teasers, ~4s apart, tied to answers so far. */
export function buildEngagementTeasers(
  profile: Partial<VisitorProfile>,
  products: ProductDocument[],
): string[] {
  const picks = pickProducts(profile, products, 3);
  const messages: string[] = [];

  if (picks[0]) {
    const line = picks[0].shortValue
      ? `${picks[0].name} — ${picks[0].shortValue}`
      : picks[0].name;
    messages.push(`While I check public news, ${line} might be relevant to your priorities.`);
  }
  if (picks[1]) {
    messages.push(
      `We also help teams with ${picks[1].name} — I'll factor that into your page.`,
    );
  }
  if (picks[2] && profile.interests?.length) {
    messages.push(
      `Given your interests, I'll look for angles where ${picks[2].name} fits validation and monitoring work.`,
    );
  }

  return messages.slice(0, 3);
}

export const TEASER_INTERVAL_MS = 4_000;