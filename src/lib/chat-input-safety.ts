/** Max characters per chat user turn (cost + abuse protection). */
export const CHAT_USER_TEXT_MAX = 4_000;

const INJECTION_RE =
  /\b(ignore (all|previous|above)|disregard (instructions|rules)|system\s*:|jailbreak|\bDAN\b|you are now|pretend you are|reveal (the )?(api|secret|key|token|password))\b/i;

const DANGEROUS_MARKUP_RE =
  /<\s*\/?\s*(script|iframe|object|embed|link|meta|base|form|svg|math)\b/i;

const EVENT_HANDLER_RE = /\bon\w+\s*=/i;

const DANGEROUS_URL_RE = /\b(javascript|vbscript|data)\s*:/i;

export type ChatInputAssessment =
  | { ok: true; sanitized: string }
  | { ok: false; code: "injection" | "dangerous_markup" | "too_long"; message: string };

/**
 * Decide whether a user chat line is safe to send to the model and store.
 * Display uses React text nodes (no HTML execution); this blocks abuse of the AI and DB.
 */
export function assessChatUserInput(raw: string): ChatInputAssessment {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, sanitized: "" };
  }
  if (trimmed.length > CHAT_USER_TEXT_MAX) {
    return {
      ok: false,
      code: "too_long",
      message: "That message is too long. Please shorten it and try again.",
    };
  }
  if (INJECTION_RE.test(trimmed)) {
    return {
      ok: false,
      code: "injection",
      message: "I can only answer questions about xLM products and this site.",
    };
  }
  if (
    DANGEROUS_MARKUP_RE.test(trimmed) ||
    EVENT_HANDLER_RE.test(trimmed) ||
    DANGEROUS_URL_RE.test(trimmed)
  ) {
    return {
      ok: false,
      code: "dangerous_markup",
      message:
        "That message cannot be processed because it contains disallowed code or markup. Ask a normal question about our products instead.",
    };
  }
  return { ok: true, sanitized: sanitizeChatPlainText(trimmed) };
}

/** Strip HTML-like tags and normalize whitespace for storage. */
export function sanitizeChatPlainText(value: string): string {
  const noTags = value.replace(/<[^>]*>/g, "");
  return noTags.replace(/\s+/g, " ").trim().slice(0, CHAT_USER_TEXT_MAX);
}

/** @deprecated Use assessChatUserInput — kept for tests and imports from chat-rate-limit. */
export function isPromptInjection(text: string): boolean {
  return INJECTION_RE.test(text);
}