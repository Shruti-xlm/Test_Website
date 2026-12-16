import { readFileSync, existsSync } from "fs";
import { join } from "path";
import type {
  ProductDocument,
  SectionDocument,
  SiteSettings,
  VisitorProfile,
} from "@/sanity/types";
import { rankAtomsForProfile } from "@/lib/visitor-priorities";

export type ContentAtomType =
  | "benefit"
  | "stat"
  | "proof"
  | "feature"
  | "faq"
  | "cta"
  | "productFact";

export interface ContentAtom {
  id: string;
  type: ContentAtomType;
  text: string;
  locked: boolean;
  sourceId: string;
  sourceUrl?: string;
  roles?: string[];
  interests?: string[];
  industries?: string[];
  meta?: Record<string, string>;
}

export interface IngestChunk {
  id: string;
  url: string;
  title: string;
  text: string;
  type: string;
}

export interface ContentLibrary {
  atoms: ContentAtom[];
  byId: Map<string, ContentAtom>;
}

const LOCKED_PATTERNS = [
  /\d+(\.\d+)?%?/,
  /\b21\s*CFR\b/i,
  /\bPart\s*11\b/i,
  /\bFDA\b/i,
  /\bIQ\/OQ\/PQ\b/i,
  /\bURS\b/i,
  /\bcIV\b/i,
  /\bcEMS\b/i,
  /\bcIGA\b/i,
  /\bcTM\b/i,
  /\bcPdM\b/i,
  /\bcRPA\b/i,
  /\bxLM\b/i,
];

const PRODUCT_NAMES =
  /\b(cIV|cEMS|cIGA|cTM|cPdM|cRPA|Continuous Intelligence|xLM)\b/gi;

export function isLockedText(text: string): boolean {
  return LOCKED_PATTERNS.some((re) => re.test(text));
}

function atomId(
  sourceId: string,
  type: ContentAtomType,
  index: number,
): string {
  return `${sourceId}:${type}:${index}`;
}

function pushAtom(
  list: ContentAtom[],
  partial: Omit<ContentAtom, "locked"> & { locked?: boolean },
) {
  const text = partial.text.trim();
  if (!text) return;
  list.push({
    ...partial,
    text,
    locked: partial.locked ?? isLockedText(text),
  });
}

export function atomsFromSection(section: SectionDocument): ContentAtom[] {
  const atoms: ContentAtom[] = [];
  const sourceId = `sanity:${section._id}`;
  const tags = {
    roles: section.roles,
    interests: section.interests,
    industries: section.industries,
  };

  if (section.heading) {
    pushAtom(atoms, {
      id: atomId(sourceId, "benefit", 0),
      type: "benefit",
      text: section.heading,
      sourceId,
      ...tags,
      meta: { field: "heading", kind: section.kind },
    });
  }
  if (section.subheading) {
    pushAtom(atoms, {
      id: atomId(sourceId, "benefit", 1),
      type: "benefit",
      text: section.subheading,
      sourceId,
      ...tags,
      meta: { field: "subheading", kind: section.kind },
    });
  }

  section.stats?.forEach((s, i) => {
    const text = [s.value, s.label].filter(Boolean).join(" — ");
    pushAtom(atoms, {
      id: atomId(sourceId, "stat", i),
      type: "stat",
      text,
      sourceId,
      ...tags,
      meta: { value: s.value ?? "", label: s.label ?? "", kind: section.kind },
    });
  });

  section.testimonials?.forEach((t, i) => {
    const text = [t.quote, t.name, t.title, t.company].filter(Boolean).join(" | ");
    pushAtom(atoms, {
      id: atomId(sourceId, "proof", i),
      type: "proof",
      text,
      sourceId,
      ...tags,
      meta: {
        quote: t.quote ?? "",
        name: t.name ?? "",
        kind: section.kind,
      },
    });
  });

  section.faqs?.forEach((f, i) => {
    const text = `${f.question ?? ""}\n${f.answer ?? ""}`.trim();
    pushAtom(atoms, {
      id: atomId(sourceId, "faq", i),
      type: "faq",
      text,
      sourceId,
      ...tags,
      meta: { question: f.question ?? "", kind: section.kind },
    });
  });

  section.steps?.forEach((s, i) => {
    const text = [s.title, s.description, s.badge].filter(Boolean).join(" — ");
    pushAtom(atoms, {
      id: atomId(sourceId, "feature", i),
      type: "feature",
      text,
      sourceId,
      ...tags,
      meta: { step: s.number ?? String(i + 1), kind: section.kind },
    });
  });

  section.articles?.forEach((a, i) => {
    const text = [a.category, a.title, a.excerpt].filter(Boolean).join(" — ");
    pushAtom(atoms, {
      id: atomId(sourceId, "benefit", 10 + i),
      type: "benefit",
      text,
      sourceId,
      ...tags,
      meta: { kind: "insights" },
    });
  });

  if (section.ctaPrimary?.label) {
    pushAtom(atoms, {
      id: atomId(sourceId, "cta", 0),
      type: "cta",
      text: section.ctaPrimary.label,
      sourceId,
      ...tags,
      meta: { href: section.ctaPrimary.href ?? "#contact" },
    });
  }

  section.roiTabs?.forEach((tab, i) => {
    const text = [
      tab.tabLabel,
      tab.headlineStat,
      ...(tab.before?.map((b) => b.label) ?? []),
      ...(tab.after?.map((a) => a.label) ?? []),
    ]
      .filter(Boolean)
      .join(" — ");
    pushAtom(atoms, {
      id: atomId(sourceId, "stat", 50 + i),
      type: "stat",
      text,
      sourceId,
      ...tags,
      meta: { tab: tab.tabLabel ?? "", kind: "roi" },
    });
  });

  return atoms;
}

export function atomsFromProduct(product: ProductDocument): ContentAtom[] {
  const atoms: ContentAtom[] = [];
  const sourceId = `sanity:${product._id}`;
  const tags = {
    roles: product.roles,
    interests: product.interests,
    industries: product.industries,
  };

  pushAtom(atoms, {
    id: atomId(sourceId, "productFact", 0),
    type: "productFact",
    text: `${product.name}: ${product.shortValue ?? ""}`.trim(),
    sourceId,
    ...tags,
    meta: { code: product.code ?? "", productId: product._id },
  });

  product.bullets?.forEach((b, i) => {
    pushAtom(atoms, {
      id: atomId(sourceId, "productFact", i + 1),
      type: "productFact",
      text: b,
      sourceId,
      ...tags,
      meta: { code: product.code ?? "", productId: product._id },
    });
  });

  return atoms;
}

export function atomsFromIngest(chunks: IngestChunk[]): ContentAtom[] {
  const atoms: ContentAtom[] = [];
  for (const chunk of chunks) {
    const sourceId = `ingest:${chunk.id}`;
    const sentences = chunk.text
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 24);

    sentences.forEach((sentence, i) => {
      let type: ContentAtomType = "benefit";
      if (/\?$/.test(sentence)) type = "faq";
      else if (/\d+(\.\d+)?%/.test(sentence)) type = "stat";
      else if (/^"/.test(sentence) || sentence.includes("recommend")) type = "proof";
      else if (/book|demo|trial|contact/i.test(sentence)) type = "cta";
      else if (/\bcIV\b|\bcEMS\b|\bAgent\b/i.test(sentence)) type = "productFact";

      pushAtom(atoms, {
        id: atomId(sourceId, type, i),
        type,
        text: sentence,
        sourceId,
        sourceUrl: chunk.url,
        meta: { ingestType: chunk.type, title: chunk.title },
      });
    });
  }
  return atoms;
}

export function loadIngestChunks(): IngestChunk[] {
  const path = join(process.cwd(), "data", "library.json");
  if (!existsSync(path)) return [];
  try {
    const raw = readFileSync(path, "utf8");
    const parsed = JSON.parse(raw) as { chunks?: IngestChunk[] } | IngestChunk[];
    if (Array.isArray(parsed)) return parsed;
    return parsed.chunks ?? [];
  } catch {
    return [];
  }
}

export function buildContentLibrary(input: {
  sections: SectionDocument[];
  products: ProductDocument[];
  settings?: SiteSettings | null;
}): ContentLibrary {
  const atoms: ContentAtom[] = [];

  if (input.settings?.siteName) {
    pushAtom(atoms, {
      id: "sanity:siteSettings:benefit:0",
      type: "benefit",
      text: input.settings.siteName,
      sourceId: "sanity:siteSettings",
    });
  }
  if (input.settings?.footer?.tagline) {
    pushAtom(atoms, {
      id: "sanity:siteSettings:benefit:1",
      type: "benefit",
      text: input.settings.footer.tagline,
      sourceId: "sanity:siteSettings",
    });
  }

  for (const section of input.sections) {
    atoms.push(...atomsFromSection(section));
  }
  for (const product of input.products) {
    atoms.push(...atomsFromProduct(product));
  }
  atoms.push(...atomsFromIngest(loadIngestChunks()));

  const byId = new Map(atoms.map((a) => [a.id, a]));
  return { atoms, byId };
}

export function summarizeAtomsForPrompt(
  library: ContentLibrary,
  limit = 120,
): { id: string; type: ContentAtomType; text: string; locked: boolean }[] {
  return library.atoms.slice(0, limit).map((a) => ({
    id: a.id,
    type: a.type,
    text: a.text.slice(0, 220),
    locked: a.locked,
  }));
}

export function filterAtomsByProfile(
  library: ContentLibrary,
  profile: VisitorProfile,
): ContentAtom[] {
  return rankAtomsForProfile(library.atoms, profile).slice(0, 96);
}

/** Allowed numeric/product tokens from selected locked atoms */
export function allowedClaimsFromAtoms(atoms: ContentAtom[]): {
  numbers: Set<string>;
  products: Set<string>;
} {
  const numbers = new Set<string>();
  const products = new Set<string>();
  for (const a of atoms) {
    const matches = a.text.match(/\d+(\.\d+)?%?/g);
    matches?.forEach((m) => numbers.add(m));
    const prods = a.text.match(PRODUCT_NAMES);
    prods?.forEach((p) => products.add(p.toLowerCase()));
  }
  return { numbers, products };
}

const BANNED_COPY =
  /\b(revolutionize|unlock|seamless|cutting-edge|game-?changer|synergy|leverage)\b/i;

export function sanitizeMarketingCopy(text: string): string {
  return text
    .replace(BANNED_COPY, "")
    .replace(/!/g, ".")
    .replace(/\s+/g, " ")
    .trim();
}

export function validateFreeText(
  text: string,
  allowed: ReturnType<typeof allowedClaimsFromAtoms>,
): boolean {
  const nums = text.match(/\d+(\.\d+)?%?/g) ?? [];
  for (const n of nums) {
    if (!allowed.numbers.has(n)) return false;
  }
  const prods = text.match(PRODUCT_NAMES) ?? [];
  for (const p of prods) {
    if (!allowed.products.has(p.toLowerCase())) return false;
  }
  if (/\b21\s*CFR\b/i.test(text) && !allowed.numbers.size && !text.includes("21 CFR")) {
    return false;
  }
  return !BANNED_COPY.test(text);
}