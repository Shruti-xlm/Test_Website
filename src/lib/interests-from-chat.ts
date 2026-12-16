const INTEREST_KEYWORDS: Record<string, RegExp> = {
  validation: /\b(validat|civ|iq\s*o\s*pq|commissioning)\b/i,
  monitoring: /\b(monitor|cems|temperature|mapping|ctm|environmental)\b/i,
  compliance: /\b(audit|compliance|ciga|regulatory|fda|ema)\b/i,
  cost: /\b(cost|roi|savings|efficien)\b/i,
};

/** Merge chat-mentioned topics into profile interests; returns null if unchanged. */
export function mergeInterestsFromChatMessage(
  message: string,
  current: string[] | undefined,
): string[] | null {
  const next = new Set(current ?? []);
  let changed = false;

  for (const [value, pattern] of Object.entries(INTEREST_KEYWORDS)) {
    if (pattern.test(message) && !next.has(value)) {
      next.add(value);
      changed = true;
    }
  }

  if (!changed) return null;
  return [...next];
}