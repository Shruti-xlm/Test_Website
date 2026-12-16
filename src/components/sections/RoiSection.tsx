"use client";

import { useEffect, useState } from "react";
import type { SectionDocument } from "@/sanity/types";
import { roiTabKey } from "@/sanity/types";
import { Reveal } from "@/components/ui/Reveal";

export function RoiSection({
  section,
  defaultTabId,
}: {
  section: SectionDocument;
  defaultTabId: string | null;
}) {
  const tabs = section.roiTabs ?? [];
  const initial =
    tabs.find((t) => roiTabKey(t) === defaultTabId)?.tabLabel ??
    tabs[0]?.tabLabel ??
    "";
  const [active, setActive] = useState(initial);

  useEffect(() => {
    if (defaultTabId) {
      const match = tabs.find((t) => roiTabKey(t) === defaultTabId);
      if (match?.tabLabel) setActive(match.tabLabel);
    }
  }, [defaultTabId, section._id, tabs]);

  const current = tabs.find((t) => t.tabLabel === active) ?? tabs[0];

  if (!tabs.length) return null;

  return (
    <Reveal id="roi" className="xlm-section-pad scroll-mt-28 border-b border-slate-200/60 bg-white/70">
      <div className="xlm-container">
        <h2 className="xlm-heading-lg text-center">ROI before & after</h2>
        {section.subheading && (
          <p className="mx-auto mt-4 max-w-2xl text-center text-slate-600">
            {section.subheading}
          </p>
        )}

        <div
          role="tablist"
          aria-label="ROI by product line"
          className="mt-10 flex flex-wrap justify-center gap-2"
        >
          {tabs.map((tab) => {
            const selected = tab.tabLabel === active;
            return (
              <button
                key={tab.tabLabel}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => tab.tabLabel && setActive(tab.tabLabel)}
                className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${
                  selected
                    ? "bg-teal-900 text-white shadow-md"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.tabLabel}
              </button>
            );
          })}
        </div>

        {current && (
          <div
            role="tabpanel"
            className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-8 shadow-sm sm:p-10"
          >
            <p className="text-center text-2xl font-bold text-teal-900 sm:text-3xl">
              {current.headlineStat}
            </p>
            <div className="mt-10 grid gap-8 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Before
                </h4>
                <ul className="mt-4 space-y-4">
                  {(current.before ?? []).map((item) => (
                    <li key={item.label} className="rounded-xl bg-white p-4 shadow-sm">
                      <p className="font-semibold text-slate-900">{item.label}</p>
                      <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold uppercase tracking-wide text-teal-700">
                  After
                </h4>
                <ul className="mt-4 space-y-4">
                  {(current.after ?? []).map((item) => (
                    <li
                      key={item.label}
                      className="rounded-xl border border-teal-100 bg-teal-50/60 p-4"
                    >
                      <p className="font-semibold text-slate-900">{item.label}</p>
                      <p className="mt-1 text-sm text-slate-700">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </Reveal>
  );
}