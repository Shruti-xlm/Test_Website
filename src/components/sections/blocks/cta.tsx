import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

function ClosingCtaPanel({ data }: { data: SectionBlockData }) {
  return (
    <div className="ci-closing-cta mx-auto max-w-3xl overflow-hidden px-3 py-8 text-center sm:rounded-2xl sm:px-6 sm:py-12 lg:py-16">
      <h2 className="font-heading text-balance text-pretty text-xl font-bold tracking-tight text-ink-950 sm:text-3xl lg:text-4xl">
        {data.section.heading}
      </h2>
      {data.section.subheading ? (
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-xs leading-relaxed text-ink-600 sm:text-base lg:text-lg">
          {data.section.subheading}
        </p>
      ) : null}
      <div className="mt-6 flex flex-col flex-wrap justify-center gap-3 sm:flex-row">
        {data.section.ctaPrimary?.label ? (
          <ButtonLink
            href={data.section.ctaPrimary.href ?? "#contact"}
            size="lg"
            className="w-full sm:w-auto sm:shadow-md"
          >
            {data.section.ctaPrimary.label}
          </ButtonLink>
        ) : null}
        {data.section.ctaSecondary?.label ? (
          <ButtonLink
            href={data.section.ctaSecondary.href ?? "#products"}
            variant="secondary"
            size="lg"
            className="w-full sm:w-auto"
          >
            {data.section.ctaSecondary.label}
          </ButtonLink>
        ) : null}
      </div>
    </div>
  );
}

export function CtaBand({ data }: { data: SectionBlockData }) {
  return (
    <SectionShell className="!py-12 sm:!py-16">
      <Container className="max-w-[1200px] py-0">
        <ClosingCtaPanel data={data} />
      </Container>
    </SectionShell>
  );
}

export function CtaCard({ data }: { data: SectionBlockData }) {
  return (
    <SectionShell>
      <Container className="max-w-[1200px] py-0">
        <ClosingCtaPanel data={data} />
      </Container>
    </SectionShell>
  );
}