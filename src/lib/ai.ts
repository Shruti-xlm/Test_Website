import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export const AI_KEY_MISSING = "AI key not configured";

export function isRetriableComposeError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("compose_timeout") ||
    /high demand|try again later|429|quota|rate.?limit|resource.?exhausted|overloaded/i.test(
      msg,
    )
  );
}

/** User-safe copy when Gemini/OpenAI compose fails (page still uses role-based fallback). */
export function userFacingAiError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes(AI_KEY_MISSING)) {
    return AI_KEY_MISSING;
  }
  if (msg.includes("compose_timeout")) {
    return "Personalization took too long — your role-based page is live. Use Personalize again in the guide to retry full AI copy.";
  }
  if (/not found|404|invalid.*model|model.*not/i.test(msg)) {
    return "AI model unavailable — check AI_MODEL in .env.local (e.g. gemini-2.0-flash). Showing role-based layout.";
  }
  if (
    /high demand|try again later|429|quota|rate.?limit|resource.?exhausted|overloaded/i.test(
      msg,
    )
  ) {
    return "AI is rate-limited right now — your role-based page is live. Wait a minute and personalize again.";
  }
  return "Full AI copy unavailable — your role and interests still personalize the page.";
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY?.trim());
}

const DEFAULT_MODELS: Record<string, string> = {
  google: "gemini-2.0-flash",
  openai: "gpt-4o-mini",
  groq: "llama-3.3-70b-versatile",
};

export function getModel(): LanguageModel {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(AI_KEY_MISSING);
  }

  const provider = (process.env.AI_PROVIDER ?? "google").toLowerCase();
  const modelId = process.env.AI_MODEL?.trim() || DEFAULT_MODELS[provider];

  if (!modelId) {
    throw new Error(`Unknown AI provider: ${provider}`);
  }

  switch (provider) {
    case "openai":
      return createOpenAI({ apiKey })(modelId);
    case "groq":
      return createGroq({ apiKey })(modelId);
    case "google":
      return createGoogleGenerativeAI({ apiKey })(modelId);
    default:
      throw new Error(`Unsupported AI_PROVIDER: ${provider}`);
  }
}