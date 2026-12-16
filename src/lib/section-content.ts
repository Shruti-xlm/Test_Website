import type { StatItem, HowStep, FaqItem, Testimonial, ArticleCard } from "@/sanity/types";
import type { ContentAtom } from "@/lib/content-library";

export function labelIllustrativeMetric(label: string): string {
  const t = label.trim();
  if (!t) return t;
  if (/\(fictional\)|\(illustrative\)|\(demo\)/i.test(t)) return t;
  return `${t} (illustrative)`;
}

const QUANT_IN_TEXT = /\$|€|£|\d+\s*%|%\s*faster|payback|per release/i;

export function labelIllustrativeRoiText(text: string): string {
  const t = text.trim();
  if (!t) return t;
  if (!QUANT_IN_TEXT.test(t)) return t;
  if (/\(illustrative\)|\(fictional\)|\(demo\)/i.test(t)) return t;
  return `${t} (illustrative)`;
}

export function parseStatFromAtom(atom: ContentAtom, index: number, fallback?: StatItem[]): StatItem {
  if (atom.meta?.value && atom.meta?.label) {
    return { value: atom.meta.value, label: atom.meta.label };
  }

  const fromDash = atom.text.split(" — ");
  if (fromDash.length >= 2) {
    return { value: fromDash[0].trim(), label: fromDash.slice(1).join(" — ").trim() };
  }

  const pct = atom.text.match(/^(\d+(\.\d+)?%?)\s+(.+)$/);
  if (pct) {
    return { value: pct[1], label: pct[3] };
  }

  return fallback?.[index] ?? { value: atom.text.slice(0, 12), label: atom.text };
}

function statIdentity(s: StatItem): string {
  const value = (s.value ?? "").trim().toLowerCase();
  const label = labelIllustrativeMetric(s.label ?? "")
    .trim()
    .toLowerCase();
  return `${value}::${label}`;
}

export function fillStats(current: StatItem[], fallback: StatItem[] | undefined, min = 4): StatItem[] {
  const seen = new Set<string>();
  const pushUnique = (list: StatItem[], item: StatItem) => {
    const normalized = { ...item, label: labelIllustrativeMetric(item.label ?? "") };
    const id = statIdentity(normalized);
    if (seen.has(id)) return;
    seen.add(id);
    list.push(normalized);
  };

  const out: StatItem[] = [];
  for (const s of current) {
    if (!s.value?.trim() || !s.label?.trim()) continue;
    pushUnique(out, s);
  }
  for (const item of fallback ?? []) {
    if (out.length >= min) break;
    if (!item.value?.trim() || !item.label?.trim()) continue;
    pushUnique(out, item);
  }
  if (!out.length) {
    return (fallback ?? []).slice(0, min).map((s) => ({
      ...s,
      label: labelIllustrativeMetric(s.label ?? ""),
    }));
  }
  return out.slice(0, min);
}

export function fillSteps(current: HowStep[], fallback: HowStep[] | undefined, min = 3): HowStep[] {
  const out = current.filter((s) => s.title?.trim());
  for (const item of fallback ?? []) {
    if (out.length >= min) break;
    if (out.some((o) => o.title === item.title)) continue;
    out.push(item);
  }
  return out.length ? out.slice(0, min) : (fallback ?? []).slice(0, min);
}

export function fillFaqs(current: FaqItem[], fallback: FaqItem[] | undefined, min = 4): FaqItem[] {
  const out = current.filter((f) => f.question?.trim());
  for (const item of fallback ?? []) {
    if (out.length >= min) break;
    if (out.some((o) => o.question === item.question)) continue;
    out.push(item);
  }
  return out.length ? out.slice(0, 6) : (fallback ?? []).slice(0, min);
}

function illustrativeTestimonial(t: Testimonial): Testimonial {
  const company = t.company?.trim();
  if (company && !/illustrative|fictional|demo/i.test(company)) {
    return { ...t, company: `${company} (illustrative)` };
  }
  if (!company) return { ...t, company: "Illustrative example" };
  return t;
}

export function fillTestimonials(
  current: Testimonial[],
  fallback: Testimonial[] | undefined,
  min = 2,
): Testimonial[] {
  const out = current.filter((t) => t.quote?.trim()).map(illustrativeTestimonial);
  for (const item of fallback ?? []) {
    if (out.length >= min) break;
    out.push(illustrativeTestimonial(item));
  }
  return out.length
    ? out.slice(0, 3)
    : (fallback ?? []).slice(0, min).map(illustrativeTestimonial);
}

export function fillArticles(
  current: ArticleCard[],
  fallback: ArticleCard[] | undefined,
  min = 3,
): ArticleCard[] {
  const out = current.filter((a) => a.title?.trim());
  for (const item of fallback ?? []) {
    if (out.length >= min) break;
    out.push(item);
  }
  return out.length ? out.slice(0, 3) : (fallback ?? []).slice(0, min);
}

/** Grid columns that stay balanced for 1–4 metrics */
export function statGridClass(count: number): string {
  const n = Math.max(1, Math.min(count, 4));
  if (n === 1) return "mx-auto grid w-full max-w-sm grid-cols-1";
  if (n === 2) return "mx-auto grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2";
  if (n === 3) return "grid w-full grid-cols-1 gap-4 sm:grid-cols-3";
  return "ds-grid-stretch w-full sm:grid-cols-2 lg:grid-cols-4";
}