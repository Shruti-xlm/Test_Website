import { ROLE_CHAT_OPTIONS, type RoleSelectionValue } from "@/lib/roles";

/** Turn spoken email ("john at acme dot com") into a usable address. */
export function normalizeSpeechToEmail(raw: string): string {
  let s = raw.toLowerCase().trim();
  s = s.replace(/\s+at\s+/gi, "@");
  s = s.replace(/\s+dot\s+/gi, ".");
  s = s.replace(/[,;]/g, " ");
  s = s.replace(/\s+/g, "");
  return s;
}

export function cleanSpokenName(raw: string): string {
  return raw
    .replace(/^(my name is|i am|i'm|this is|it's)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

const ROLE_SPEECH_HINTS: { value: RoleSelectionValue; patterns: RegExp[] }[] = [
  {
    value: "quality",
    patterns: [/quality/, /compliance/, /qa\b/, /assurance/],
  },
  {
    value: "validation_eng",
    patterns: [/validation/, /csv/, /computer system validation/],
  },
  { value: "it", patterns: [/\bit\b/, /digital/, /systems/, /informatics/] },
  { value: "lab_qc", patterns: [/lab/, /qc\b/, /quality control/] },
  {
    value: "manufacturing",
    patterns: [/manufactur/, /production/, /operations/],
  },
  { value: "exec", patterns: [/executive/, /leadership/, /vp\b/, /director/] },
  { value: "other", patterns: [/explor/, /other/, /just looking/] },
];

export function matchRoleFromSpeech(text: string): RoleSelectionValue | null {
  const t = text.toLowerCase();
  for (const { value, patterns } of ROLE_SPEECH_HINTS) {
    if (patterns.some((p) => p.test(t))) return value;
  }
  for (const opt of ROLE_CHAT_OPTIONS) {
    const short = opt.label.split("/")[0]?.trim().toLowerCase() ?? "";
    if (short.length > 4 && t.includes(short.slice(0, 12))) {
      return opt.value;
    }
  }
  return null;
}

const INTEREST_SPEECH: { value: string; patterns: RegExp[] }[] = [
  { value: "validation", patterns: [/validat/, /urs/, /iq\b|oq\b|pq\b/] },
  { value: "monitoring", patterns: [/monitor/, /environment/, /mapping/, /temp/] },
  { value: "compliance", patterns: [/audit/, /compliance/, /inspect/] },
  { value: "cost", patterns: [/cost/, /roi/, /savings/, /budget/] },
];

export function matchInterestsFromSpeech(text: string): string[] {
  const t = text.toLowerCase();
  const found = new Set<string>();
  for (const { value, patterns } of INTEREST_SPEECH) {
    if (patterns.some((p) => p.test(t))) found.add(value);
  }
  return [...found];
}

export function speechImpliesFinish(text: string): boolean {
  return /\b(done|finish|ready|build|continue|that's all|thats all|submit)\b/i.test(
    text,
  );
}