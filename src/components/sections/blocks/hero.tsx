import Image from "next/image";
import { urlFor } from "@/sanity/image";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { fillStats } from "@/lib/section-content";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

function copy(data: SectionBlockData) {
  const { section, greeting } = data;
  return {
    heading: greeting?.headline ?? section.heading ?? "",
    subheading: greeting?.intro ?? section.subheading ?? "",
    primary: section.ctaPrimary,
    secondary:
      data.heroSecondaryLabel && data.heroSecondaryHref
        ? { label: data.heroSecondaryLabel, href: data.heroSecondaryHref }
        : section.ctaSecondary,
    visitorGreeting: data.visitorGreeting ?? null,
    heroBullets: data.heroBullets ?? [],
  };
}

export function HeroSplit({ data }: { data: SectionBlockData }) {
  const c = copy(data);
  const imageUrl = data.section.image
    ? urlFor(data.section.image).width(960).height(720).fit("crop").url()
    : null;
  return (
    <SectionShell id="home" hero>
      <div className="ds-ambient-grid absolute inset-0" aria-hidden />
      <div className="ds-hero-glow" aria-hidden />
      <Container className="relative py-0">
        <div className="ds-grid-stretch items-center lg:grid-cols-2 lg:gap-16">
          <HeroCopy c={c} align="left" />
          <Card className="overflow-hidden border-blue-200 bg-surface shadow-[var(--shadow-2)]">
            {imageUrl ? (
              <div className="relative aspect-[5/4] w-full">
                <Image src={imageUrl} alt="" fill className="object-cover" priority sizes="50vw" />
              </div>
            ) : (
              <CardBody className="relative aspect-[5/4] overflow-hidden bg-blue-100">
                <div className="ds-ambient-grid absolute inset-0 opacity-40" aria-hidden />
                <div className="relative">
                  <p className="ds-eyebrow text-primary">Continuous intelligence</p>
                  <p className="mt-4 text-section-title font-light text-ink-950">
                    Discover · Automate · Assure
                  </p>
                  <ul className="mt-6 space-y-2 text-body-sm text-ink-600">
                    <li>Validation orchestration</li>
                    <li>Live monitoring</li>
                    <li>Audit-ready evidence</li>
                  </ul>
                </div>
              </CardBody>
            )}
          </Card>
        </div>
      </Container>
    </SectionShell>
  );
}

export function HeroCentered({ data }: { data: SectionBlockData }) {
  const c = copy(data);
  return (
    <SectionShell id="home" hero>
      <Container className="py-0 text-center">
        <HeroCopy c={c} align="center" />
      </Container>
    </SectionShell>
  );
}

export function HeroWithStats({ data }: { data: SectionBlockData }) {
  const c = copy(data);
  const stats = fillStats(
    data.section.stats ?? [],
    [
      { value: "75%", label: "Faster validation" },
      { value: "60%", label: "Lower cost" },
      { value: "24/7", label: "Monitoring" },
    ],
    3,
  );
  return (
    <SectionShell id="home" hero>
      <Container className="py-0">
        <HeroCopy c={c} align="left" />
        <ul className="mx-auto mt-10 grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <li key={s.label} className="list-none">
              <Card className="ds-stat-card h-full min-h-[6.5rem] border-ink-200">
                <CardBody className="flex flex-col items-center justify-center py-6 text-center">
                  <p className="text-page-title font-light tabular-nums text-ink-950">{s.value}</p>
                  <p className="mt-2 max-w-[11rem] text-balance text-pretty text-caption text-ink-600">
                    {s.label}
                  </p>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}

function HeroCopy({
  c,
  align,
}: {
  c: ReturnType<typeof copy>;
  align: "left" | "center";
}) {
  return (
    <div
      className={`ds-animate-rise space-y-5 ${align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-2xl"}`}
    >
      <Badge tone="info">GxP · AI-native</Badge>
      {c.visitorGreeting ? (
        <p className="text-body font-medium text-ink-800">{c.visitorGreeting}</p>
      ) : null}
      <h1 className="ds-page-title text-balance text-pretty text-ink-950">{c.heading}</h1>
      <p className="max-w-2xl text-body-lg leading-relaxed text-pretty text-ink-600">
        {c.subheading}
      </p>
      {c.heroBullets.length > 0 ? (
        <ul className="flex flex-col gap-2 pt-2 text-body-sm text-ink-600 sm:flex-row sm:flex-wrap sm:gap-4">
          {c.heroBullets.map((b) => (
            <li key={b} className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-xs bg-primary" aria-hidden />
              {b}
            </li>
          ))}
        </ul>
      ) : null}
      <div
        className={`flex flex-wrap gap-2 pt-1 ${align === "center" ? "justify-center" : ""}`}
      >
        {c.primary?.label && (
          <ButtonLink href={c.primary.href ?? "#contact"} size="lg">
            {c.primary.label}
          </ButtonLink>
        )}
        {c.secondary?.label && (
          <ButtonLink href={c.secondary.href ?? "#products"} variant="secondary" size="lg">
            {c.secondary.label}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
