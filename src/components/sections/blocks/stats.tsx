import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { fillStats, statGridClass } from "@/lib/section-content";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

const FALLBACK_STATS = [
  { value: "90%+", label: "Validation cost savings (illustrative)" },
  { value: "24/7", label: "Automated monitoring (illustrative)" },
  { value: "3x", label: "Audit throughput (illustrative)" },
  { value: "60%", label: "Lower quality cost (illustrative)" },
];

function useStats(data: SectionBlockData, min: number) {
  return fillStats(data.section.stats ?? [], FALLBACK_STATS, min);
}

function StatCard({
  value,
  label,
  inverted,
}: {
  value?: string;
  label?: string;
  inverted?: boolean;
}) {
  return (
    <Card
      className={
        inverted
          ? "h-full min-h-[7.5rem] border-white/25 bg-white/10 text-on-primary shadow-none"
          : "ds-stat-card h-full min-h-[7.5rem] border-ink-200 bg-surface"
      }
    >
      <CardBody className="flex h-full flex-col items-center justify-center px-4 py-6 text-center">
        <p
          className={`text-page-title font-light tabular-nums tracking-tight ${inverted ? "" : "text-ink-950"}`}
        >
          {value}
        </p>
        <p
          className={`mt-2 max-w-[12rem] text-balance text-pretty text-body-sm leading-snug ${inverted ? "opacity-90" : "text-ink-600"}`}
        >
          {label}
        </p>
      </CardBody>
    </Card>
  );
}

export function StatsStrip({ data }: { data: SectionBlockData }) {
  const stats = useStats(data, 4);
  return (
    <SectionShell
      className="!py-12 text-on-primary"
      style={{ background: "var(--gradient-brand-band)" }}
    >
      <Container className="py-0">
        <SectionHeading
          title={data.section.heading ?? "Proven outcomes"}
          subtitle={data.section.subheading}
          align="center"
          inverse
          className="mx-auto"
        />
        <ul className={statGridClass(stats.length)}>
          {stats.map((s, i) => (
            <li key={`${i}-${s.value ?? ""}-${s.label ?? ""}`} className="h-full list-none">
              <StatCard value={s.value} label={s.label} inverted />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-center text-caption text-white/80">
          Illustrative metrics for demo purposes — not customer-specific guarantees.
        </p>
      </Container>
    </SectionShell>
  );
}

export function StatsCards({ data }: { data: SectionBlockData }) {
  const stats = useStats(data, 4);
  return (
    <SectionShell id="stats">
      <Container className="py-0">
        <SectionHeading
          title={data.section.heading ?? "Proven outcomes"}
          subtitle={data.section.subheading ?? "Metrics teams track after go-live."}
          align="center"
          className="mx-auto"
        />
        <ul className={statGridClass(stats.length)}>
          {stats.map((s, i) => (
            <li key={`${i}-${s.value ?? ""}-${s.label ?? ""}`} className="h-full list-none">
              <StatCard value={s.value} label={s.label} />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-center text-caption text-ink-500">
          Illustrative metrics for demo purposes — not customer-specific guarantees.
        </p>
      </Container>
    </SectionShell>
  );
}