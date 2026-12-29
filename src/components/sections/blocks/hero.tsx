import Image from "next/image";
import { urlFor } from "@/sanity/image";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { fillStats } from "@/lib/section-content";
import { CiAccentHeading } from "@/components/ui/CiAccentHeading";
import { ProductWindowMock } from "@/components/ci/ProductWindowMock";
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
    <SectionShell id="home" hero className="!pt-8 lg:!pt-12">
      <div className="ds-ambient-grid absolute inset-0" aria-hidden />
      <div className="ds-hero-glow" aria-hidden />
      <Container className="relative max-w-[1200px] py-0">
        <div className="ds-grid-stretch items-center lg:grid-cols-2 lg:gap-16">
          <HeroCopy c={c} align="left" />
          <Card className="overflow-hidden border-ink-200/80 bg-surface shadow-[0_1px_2px_rgb(15_23_43/0.04),0_40px_80px_-40px_rgb(15_23_43/0.28)]">
            {imageUrl ? (
              <div className="relative aspect-[5/4] w-full">
                <Image src={imageUrl} alt="" fill className="object-cover" priority sizes="50vw" />
              </div>
            ) : (
              <CardBody className="relative aspect-[5/4] overflow-hidden bg-blue-100">
                <div className="ds-ambient-grid absolute inset-0 opacity-40" aria-hidden />
                <div className="relative">
                  <span className="ci-eyebrow-pill">Continuous intelligence</span>
                  <p className="mt-4 font-heading text-2xl font-bold tracking-tight text-ink-950">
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

export function HeroCi({ data }: { data: SectionBlockData }) {
  const c = copy(data);
  return (
    <SectionShell
      id="home"
      hero
      className="flex min-h-[min(85svh,52rem)] items-center !pb-16 !pt-10 lg:!pt-14"
    >
      <MotionSafeGrid />
      <Container className="relative flex max-w-[1200px] flex-col items-center py-0 text-center">
        <span className="ci-eyebrow-pill">Agentic AI for GxP</span>
        {c.visitorGreeting ? (
          <p className="mb-2 text-body font-medium text-ink-700">{c.visitorGreeting}</p>
        ) : null}
        <CiAccentHeading
          as="h1"
          size="hero"
          lines={parseCiHeroLines(c.heading)}
          className="mx-auto max-w-5xl"
        />
        <p className="mx-auto mt-6 max-w-2xl text-body-lg leading-relaxed text-pretty text-ink-600">
          {c.subheading}
        </p>
        <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
          {c.primary?.label ? (
            <ButtonLink href={c.primary.href ?? "#contact"} size="lg" className="w-full sm:w-auto">
              {c.primary.label}
            </ButtonLink>
          ) : null}
          {c.secondary?.label ? (
            <ButtonLink
              href={c.secondary.href ?? "#products"}
              variant="secondary"
              size="lg"
              className="w-full sm:w-auto"
            >
              {c.secondary.label}
            </ButtonLink>
          ) : null}
        </div>
        <ProductWindowMock />
      </Container>
    </SectionShell>
  );
}

function parseCiHeroLines(heading: string) {
  if (heading.includes("|")) {
    return heading.split("|").map((part, i, arr) => ({
      text: part.trim(),
      accent: i === arr.length - 1 ? ("navy" as const) : undefined,
    }));
  }
  return [
    { text: "Validate Faster. Audit Smarter." },
    { text: "Stay Inspection-Ready.", accent: "navy" as const },
  ];
}

function MotionSafeGrid() {
  return (
    <>
      <div className="ds-ambient-grid absolute inset-0" aria-hidden />
      <div className="ds-hero-glow" aria-hidden />
    </>
  );
}

export function HeroCentered({ data }: { data: SectionBlockData }) {
  const c = copy(data);
  return (
    <SectionShell id="home" hero className="flex min-h-[min(70svh,48rem)] items-center !pt-8 lg:!pt-12">
      <Container className="max-w-[1200px] py-0 text-center">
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
    <SectionShell id="home" hero className="!pt-8 lg:!pt-12">
      <Container className="max-w-[1200px] py-0">
        <HeroCopy c={c} align="center" />
        <ul className="mx-auto mt-10 grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <li key={s.label} className="list-none">
              <Card className="ds-stat-card h-full min-h-[6.5rem] border-ink-200">
                <CardBody className="flex flex-col items-center justify-center py-6 text-center">
                  <p className="font-heading text-[2.75rem] font-extrabold tabular-nums tracking-tight text-primary">
                    {s.value}
                  </p>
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
      <span className={`ci-eyebrow-pill ${align === "center" ? "mx-auto" : ""}`}>GxP · AI-native</span>
      {c.visitorGreeting ? (
        <p className="text-body font-medium text-ink-800">{c.visitorGreeting}</p>
      ) : null}
      <h1 className="ds-page-title text-balance text-pretty text-ink-950">{c.heading}</h1>
      <p
        className={`max-w-2xl text-body-lg leading-relaxed text-pretty text-ink-600 ${align === "center" ? "mx-auto" : ""}`}
      >
        {c.subheading}
      </p>
      {c.heroBullets.length > 0 ? (
        <ul className="flex flex-col gap-2 pt-2 text-body-sm text-ink-600 sm:flex-row sm:flex-wrap sm:gap-4">
          {c.heroBullets.map((b) => (
            <li key={b} className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
              {b}
            </li>
          ))}
        </ul>
      ) : null}
      <div
        className={`flex w-full flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap ${align === "center" ? "justify-center" : ""}`}
      >
        {c.primary?.label && (
          <ButtonLink href={c.primary.href ?? "#contact"} size="lg" className="w-full sm:w-auto">
            {c.primary.label}
          </ButtonLink>
        )}
        {c.secondary?.label && (
          <ButtonLink
            href={c.secondary.href ?? "#products"}
            variant="secondary"
            size="lg"
            className="w-full sm:w-auto"
          >
            {c.secondary.label}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
