"use client";

import { useEffect, useRef } from "react";

type Props = {
  deploymentId: string;
  conversationalContext?: string;
  customGreeting?: string;
  memoryStoreKey?: string;
  className?: string;
};

export function TavusEmbedPanel({
  deploymentId,
  conversationalContext,
  customGreeting,
  memoryStoreKey,
  className,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void import("@tavus/embed");
  }, []);

  useEffect(() => {
    const el = hostRef.current?.querySelector("tavus-embed");
    if (!el) return;
    if (conversationalContext != null) {
      el.setAttribute("conversational-context", conversationalContext);
    }
    if (customGreeting != null) {
      el.setAttribute("custom-greeting", customGreeting);
    }
  }, [conversationalContext, customGreeting]);

  return (
    <div
      ref={hostRef}
      className={className}
      style={{ minHeight: "12rem", aspectRatio: "16 / 9" }}
    >
      <tavus-embed
        deployment-id={deploymentId}
        layout="inline"
        conversational-context={conversationalContext ?? ""}
        custom-greeting={customGreeting ?? ""}
        memory-stores={memoryStoreKey ?? ""}
      />
    </div>
  );
}