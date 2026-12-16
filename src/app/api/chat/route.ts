import { NextResponse } from "next/server";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { client } from "@/sanity/client";
import { ALL_PRODUCTS_QUERY, ALL_SECTIONS_QUERY } from "@/sanity/queries";
import type {
  CompanyResearchResult,
  ProductDocument,
  SectionDocument,
  VisitorProfile,
} from "@/sanity/types";
import { getModel, isAiConfigured, AI_KEY_MISSING } from "@/lib/ai";
import {
  buildChatKnowledgeContext,
  buildRoleGuidanceForPrompt,
  formatProfile,
} from "@/lib/sanity-catalog";
import { formatAllRolesForPrompt } from "@/lib/roles";
import { buildChatSessionContextForPrompt } from "@/lib/visitor-context";
import { withMockFallback } from "@/lib/mock-content";
import {
  checkChatRateLimit,
  isPromptInjection,
  recordChatMessage,
} from "@/lib/chat-rate-limit";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!isAiConfigured()) {
    return NextResponse.json({ error: AI_KEY_MISSING }, { status: 503 });
  }

  if (!checkChatRateLimit(req)) {
    return NextResponse.json(
      { error: "Chat rate limit reached. Try again later." },
      { status: 429 },
    );
  }

  let body: {
    messages: UIMessage[];
    profile?: VisitorProfile;
    companyResearch?: CompanyResearchResult | null;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const profile = body.profile ?? {};
  const companyResearch = body.companyResearch ?? null;

  const lastUser = [...body.messages].reverse().find((m) => m.role === "user");
  const lastText = lastUser?.parts
    ?.filter((p) => p.type === "text")
    .map((p) => (p.type === "text" ? p.text : ""))
    .join("") ?? "";
  if (isPromptInjection(lastText)) {
    return NextResponse.json({
      error: "I can only answer questions about xLM products and this site.",
    }, { status: 400 });
  }

  recordChatMessage(req);

  const [sections, products] = await Promise.all([
    client.fetch<SectionDocument[]>(ALL_SECTIONS_QUERY).catch(() => []),
    client.fetch<ProductDocument[]>(ALL_PRODUCTS_QUERY).catch(() => []),
  ]);

  const data = withMockFallback(null, sections ?? [], products ?? [], []);
  const knowledge = buildChatKnowledgeContext(data.sections, data.products);

  const system = [
    "You are xLM's website assistant.",
    "Answer from the Site content section (Products with bullets, FAQs, hero copy).",
    "For product questions (e.g. cPdM, cEMS, cIV), describe what the product does using that product's shortValue and bullets — do not hedge if those fields answer the question.",
    "When asked how a solution fits the visitor's role or goals, connect product capabilities to their profile; do not invent site-specific requirements or claim certainty about their facility unless the visitor stated it.",
    "Only when the question is outside Site content (pricing, legal or regulatory advice, competitors, unknown products, or policies not listed), say briefly that you do not have that detail and suggest booking a demo (#contact).",
    "Never append \"I'm not sure\" after giving a solid product answer, and never contradict yourself in the same reply.",
    "Do not give pricing, legal, or regulatory advice.",
    "Do not discuss competitors.",
    "Keep answers short (2-4 sentences).",
    "Tailor emphasis to the visitor's role priorities when relevant.",
    "",
    "Role taxonomy:",
    formatAllRolesForPrompt(),
    "",
    buildRoleGuidanceForPrompt(profile),
    "",
    buildChatSessionContextForPrompt(profile, companyResearch, data.products),
    "",
    `Visitor profile:\n${formatProfile(profile)}`,
    "",
    `Site content:\n${knowledge}`,
  ].join("\n");

  try {
    const result = streamText({
      model: getModel(),
      system,
      messages: await convertToModelMessages(body.messages),
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("chat stream failed", error);
    const message = error instanceof Error ? error.message : "Chat failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}