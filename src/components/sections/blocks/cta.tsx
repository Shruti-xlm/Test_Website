import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

export function CtaBand({ data }: { data: SectionBlockData }) {
  return (
    <SectionShell className="!py-14 text-on-primary" style={{ background: "var(--gradient-brand-band)" }}>
      <Container className="py-0 text-center">
        <h2 className="mx-auto max-w-3xl text-balance text-section-title font-light tracking-display text-pretty">
          {data.section.heading}
        </h2>
        {data.section.subheading && (
          <p className="mx-auto mt-4 max-w-2xl text-body-lg leading-relaxed text-pretty opacity-90">
            {data.section.subheading}
          </p>
        )}
        {data.section.ctaPrimary?.label && (
          <ButtonLink
            href={data.section.ctaPrimary.href ?? "#contact"}
            variant="secondary"
            size="lg"
            className="mt-8 border-ink-200 bg-surface text-primary"
          >
            {data.section.ctaPrimary.label}
          </ButtonLink>
        )}
      </Container>
    </SectionShell>
  );
}

export function CtaCard({ data }: { data: SectionBlockData }) {
  return (
    <SectionShell>
      <Container className="py-0">
        <Card className="mx-auto max-w-3xl border-primary bg-blue-50">
          <CardBody className="px-6 py-10 text-center md:px-10">
            <h2 className="text-balance text-section-title font-light text-pretty text-ink-950">
              {data.section.heading}
            </h2>
            {data.section.subheading && (
              <p className="mx-auto mt-4 max-w-xl text-body-lg leading-relaxed text-pretty text-ink-600">
                {data.section.subheading}
              </p>
            )}
            {data.section.ctaPrimary?.label && (
              <ButtonLink href={data.section.ctaPrimary.href ?? "#contact"} size="lg" className="mt-6">
                {data.section.ctaPrimary.label}
              </ButtonLink>
            )}
          </CardBody>
        </Card>
      </Container>
    </SectionShell>
  );
}