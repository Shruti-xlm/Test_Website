"use client";

import type { Question } from "@/sanity/types";
import { ChatWidget } from "@/components/ChatWidget";
import { TavusGuide } from "@/components/TavusGuide";

export function SiteGuide({
  questions,
  deploymentId,
}: {
  questions: Question[];
  deploymentId?: string;
}) {
  const mode = process.env.NEXT_PUBLIC_GUIDE_MODE?.toLowerCase();
  if (mode === "chat") {
    return <ChatWidget questions={questions} />;
  }
  return <TavusGuide deploymentId={deploymentId} />;
}