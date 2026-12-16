"use client";

import type { CompanyResearchResult } from "@/sanity/types";
import { cn } from "@/lib/cn";
import { scrollToProductAnchor } from "@/lib/product-anchor";
import {
  chatInsightDisplayStatus,
  formatContextDate,
  isPeerVendorInsight,
} from "@/lib/company-research-display";

export function ChatCompanyInsightCard({
  company,
  research,
  onTailor,
  onDecline,
  className,
}: {
  company: string;
  research: CompanyResearchResult;
  onTailor?: () => void;
  onDecline?: () => void;
  className?: string;
}) {
  const insight = research.insight;
  const status = chatInsightDisplayStatus(research);

  if (status === "unavailable") {
    return (
      <article
        className={cn(
          "rounded-lg border border-ink-200 bg-ink-50/90 p-4 text-body text-ink-800",
          className,
        )}
      >
        <p className="font-semibold text-ink-950">Company background lookup unavailable</p>
        <p className="mt-2 leading-relaxed">
          {insight?.opportunityMessage ??
            insight?.observation ??
            "Live company research is temporarily unavailable. We'll personalize from your role and interests only."}
        </p>
      </article>
    );
  }

  if (!insight) {
    return null;
  }

  if (status === "no_news") {
    const body =
      insight?.opportunityMessage?.trim() ||
      `We couldn't verify recent public context for ${company}. Your page will follow your role and interests — not assumed company facts.`;
    return (
      <article
        className={cn(
          "rounded-lg border border-ink-200 bg-surface p-4 text-body text-ink-800",
          className,
        )}
      >
        <p className="font-semibold text-ink-950">Personalizing without company news</p>
        <p className="mt-2 leading-relaxed">{body}</p>
      </article>
    );
  }

  const recs = insight.recommendations.slice(0, 3);

  return (
    <article
      className={cn(
        "rounded-lg border border-primary/25 bg-blue-50/90 p-4 shadow-[var(--shadow-1)]",
        className,
      )}
    >
      <p className="text-micro font-bold uppercase tracking-wider text-ink-500">
        {isPeerVendorInsight(insight)
          ? `Industry peer context · ${company}`
          : `Relevant capabilities · ${company}`}
      </p>

      <p className="mt-3 text-body leading-relaxed text-ink-900">
        {insight.opportunityMessage}
      </p>
      <p className="mt-2 text-caption text-ink-500">
        {isPeerVendorInsight(insight)
          ? "Sector framing only — we did not run a live news lookup for this message. Not a statement about your internal roadmap."
          : "Based on public business context — not a statement about your organization's internal plans."}
        {insight.publishedDate || insight.internalEvidence?.publishedDate ? (
          <>
            {" "}
            Source date:{" "}
            {formatContextDate(
              insight.publishedDate ?? insight.internalEvidence?.publishedDate,
            ) ?? insight.publishedDate}
          </>
        ) : null}
        {insight.sourceUrl ? (
          <>
            {" "}
            ·{" "}
            <a
              href={insight.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              {insight.sourceTitle || insight.sourcePublisher || "Public source"}
            </a>
          </>
        ) : null}
      </p>

      {recs.length > 0 ? (
        <section className="mt-4 space-y-3">
          <p className="text-micro font-bold uppercase tracking-wider text-ink-500">
            You may want to explore
          </p>
          <ul className="space-y-3">
            {recs.map((r) => (
              <li
                key={r.productId}
                className="rounded-xs border border-ink-200/80 bg-surface px-3 py-3"
              >
                <p className="font-bold text-ink-950">
                  {r.productCode ? `${r.productCode} — ` : ""}
                  {r.product}
                </p>
                {r.productDescription ? (
                  <p className="mt-1 text-body-sm text-ink-600">{r.productDescription}</p>
                ) : null}
                <p className="mt-2 text-body-sm text-ink-800">
                  <span className="font-semibold">Why explore: </span>
                  {r.why}
                </p>
                {r.href.startsWith("#") ? (
                  <button
                    type="button"
                    className="mt-2 text-body-sm font-bold text-primary hover:underline"
                    onClick={() => scrollToProductAnchor(r.href)}
                  >
                    {r.linkLabel} →
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {insight.followUp ? (
        <p className="mt-4 text-body-sm text-ink-700">{insight.followUp}</p>
      ) : null}

      {onTailor || onDecline ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {onTailor ? (
            <button
              type="button"
              onClick={onTailor}
              className="rounded-xs border border-primary bg-primary px-3 py-1.5 text-caption font-bold text-on-primary hover:bg-primary-hover"
            >
              Yes, tailor it
            </button>
          ) : null}
          {onDecline ? (
            <button
              type="button"
              onClick={onDecline}
              className="rounded-xs border border-ink-200 bg-surface px-3 py-1.5 text-caption font-bold text-ink-700 hover:border-primary/40"
            >
              No thanks
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}