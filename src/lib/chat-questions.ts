import type { Question, VisitorProfile } from "@/sanity/types";
import { isQuestionActiveForProfile } from "@/lib/visitor-context";
import { ROLE_CHAT_OPTIONS } from "@/lib/roles";

const DEFAULT_OPTIONS: Record<string, { label: string; value: string }[]> = {
  role: [...ROLE_CHAT_OPTIONS],
  interests: [
    { label: "Faster validation", value: "validation" },
    { label: "Monitoring", value: "monitoring" },
    { label: "Audit & compliance", value: "compliance" },
    { label: "Cost savings", value: "cost" },
  ],
  industry: [
    { label: "Pharma", value: "pharma" },
    { label: "Biotech", value: "biotech" },
    { label: "Medical devices", value: "meddevice" },
    { label: "CDMO / CRO", value: "cdmo" },
  ],
};

function optionsForQuestion(q: Question): { label: string; value: string }[] | undefined {
  if (q.options?.length) return q.options;
  const key = q.key ? String(q.key) : "";
  return DEFAULT_OPTIONS[key];
}

function enrichQuestion(q: Question): Question {
  const options = optionsForQuestion(q);
  if (options?.length && (q.type === "single" || q.type === "multi")) {
    return { ...q, options };
  }
  return q;
}

const DEPRECATED_KEYS = new Set([
  "name",
  "company",
  "email",
  "companyAbout",
  "recentFocus",
]);

export function sortChatQuestions(questions: Question[]): Question[] {
  return [...questions]
    .filter((q) => !q.key || !DEPRECATED_KEYS.has(q.key))
    .sort((a, b) => a.order - b.order)
    .map(enrichQuestion);
}

export function nextActiveQuestionIndex(
  questions: Question[],
  from: number,
  profile: VisitorProfile,
): number {
  let i = from;
  while (i < questions.length && !isQuestionActiveForProfile(questions[i].key, profile)) {
    i++;
  }
  return i;
}