"use client";

import type { Question } from "@/sanity/types";
import { ChatWidget } from "@/components/ChatWidget";

export function SiteGuide({ questions }: { questions: Question[] }) {
  const mode = process.env.NEXT_PUBLIC_GUIDE_MODE?.toLowerCase();
  if (mode === "chat") {
    return <ChatWidget questions={questions} />;
  }
  return null;
}