"use client";

import { useEffect, useState } from "react";
import type { SiteSettings } from "@/sanity/types";
import { Container } from "@/components/ui/Container";

const STORAGE_KEY = "ci_announcement_dismissed";

export function AnnouncementBar({
  announcement,
}: {
  announcement?: SiteSettings["announcement"];
}) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (window.localStorage.getItem(STORAGE_KEY) === "1") {
      document.body.removeAttribute("data-ci-announcement");
      setDismissed(true);
    }
  }, []);

  if (announcement?.show === false || !announcement?.text || dismissed) {
    return null;
  }

  function dismiss() {
    window.localStorage.setItem(STORAGE_KEY, "1");
    document.body.removeAttribute("data-ci-announcement");
    setDismissed(true);
  }

  return (
    <div
      role="region"
      aria-label="Announcement"
      data-ci-announcement="true"
      className="fixed top-0 z-[60] w-full bg-[var(--color-announcement,#2563eb)] text-white"
    >
      <Container className="relative flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-8 py-2 text-center text-[11px] font-medium sm:px-4 sm:py-2.5 sm:text-sm">
        <span>{announcement.text}</span>
        {announcement.href ? (
          <a
            href={announcement.href}
            className="font-semibold underline underline-offset-2 transition-ui hover:opacity-80"
          >
            More Info →
          </a>
        ) : null}
        <button
          type="button"
          onClick={dismiss}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 transition-ui hover:bg-white/10 sm:right-4"
          aria-label="Dismiss announcement"
        >
          <span aria-hidden className="text-lg leading-none">
            ×
          </span>
        </button>
      </Container>
    </div>
  );
}