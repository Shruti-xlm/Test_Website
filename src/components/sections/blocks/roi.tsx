"use client";

import { useEffect, useState } from "react";
import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Tabs } from "@/components/ui/Tabs";
import { roiTabKey } from "@/sanity/types";
import { labelIllustrativeRoiText } from "@/lib/section-content";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

export function RoiTabs({ data }: { data: SectionBlockData }) {
  const tabs = data.section.roiTabs ?? [];
  const initialKey =
    tabs.find((t) => roiTabKey(t) === data.roiDefaultTabId)?.tabLabel ??
    tabs[0]?.tabLabel ??
    "tab-0";
  const [active, setActive] = useState(initialKey);
  useEffect(() => {
    if (data.roiDefaultTabId) {
      const m = tabs.find((t) => roiTabKey(t) === data.roiDefaultTabId);
      if (m?.tabLabel) setActive(m.tabLabel);
    }
  }, [data.roiDefaultTabId, data.section._id, tabs]);

  if (!tabs.length) return null;

  return (
    <SectionShell id="roi">
      <Container className="py-0">
        <SectionHeading
          eyebrow="Proven ROI"
          title={data.section.heading ?? "Proven ROI|Across GxP Operations"}
          subtitle={data.section.subheading}
          accentLast="slate"
        />
        <Tabs
          ariaLabel="ROI by product"
          initial={active}
          onChange={setActive}
          tabs={tabs.map((tab, i) => ({
            id: tab.tabLabel ?? `tab-${i}`,
            label: tab.tabLabel ?? "ROI",
            panel: <BeforeAfterPanel tab={tab} />,
          }))}
        />
        <p className="mt-4 text-center text-caption text-ink-500">
          ROI figures are illustrative demo scenarios — not guarantees for your organization.
        </p>
      </Container>
    </SectionShell>
  );
}

function pickDefaultRoiTab(data: SectionBlockData) {
  const tabs = data.section.roiTabs ?? [];
  if (!tabs.length) return undefined;
  return (
    tabs.find((t) => roiTabKey(t) === data.roiDefaultTabId) ??
    tabs[0]
  );
}

export function RoiBeforeAfterCards({ data }: { data: SectionBlockData }) {
  const tab = pickDefaultRoiTab(data);
  if (!tab) return null;
  return (
    <SectionShell id="roi">
      <Container className="py-0">
        <SectionHeading
          eyebrow="Proven ROI"
          title={data.section.heading ?? "Proven ROI|Across GxP Operations"}
          subtitle={data.section.subheading ?? tab.headlineStat}
          accentLast="slate"
        />
        <BeforeAfterPanel tab={tab} />
        <p className="mt-4 text-center text-caption text-ink-500">
          ROI figures are illustrative demo scenarios — not guarantees for your organization.
        </p>
      </Container>
    </SectionShell>
  );
}

function BeforeAfterPanel({
  tab,
}: {
  tab: NonNullable<SectionBlockData["section"]["roiTabs"]>[number];
}) {
  return (
    <Card>
      <CardBody>
        <p className="text-center font-heading text-3xl font-extrabold tracking-tight text-primary">
          {labelIllustrativeRoiText(tab.headlineStat ?? "")}
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Column title="Before" items={tab.before ?? []} tone="neutral" />
          <Column title="After" items={tab.after ?? []} tone="positive" />
        </div>
      </CardBody>
    </Card>
  );
}

function Column({
  title,
  items,
  tone,
}: {
  title: string;
  items: { label?: string; detail?: string }[];
  tone: "neutral" | "positive";
}) {
  return (
    <div>
      <p className="ds-eyebrow text-ink-500">{title}</p>
      <ul className="mt-3 space-y-3">
        {items.map((item) => (
          <li
            key={item.label}
            className={
              tone === "positive"
                ? "rounded-[var(--radius-sm)] border border-green-100 bg-green-50 p-4"
                : "rounded-[var(--radius-sm)] border border-ink-200 bg-ink-50 p-4"
            }
          >
            <p className="font-bold text-ink-950">{labelIllustrativeRoiText(item.label ?? "")}</p>
            <p className="mt-1 text-body-sm text-ink-600">
              {labelIllustrativeRoiText(item.detail ?? "")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}