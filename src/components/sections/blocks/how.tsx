import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

const stepWashes = [
  "from-blue-50 to-ink-50",
  "from-green-50 to-ink-50",
  "from-amber-50 to-ink-50",
] as const;

export function HowSteps({ data }: { data: SectionBlockData }) {
  const steps = data.section.steps ?? [];
  return (
    <SectionShell id="how">
      <Container className="max-w-[1200px] py-0">
        <SectionHeading
          title={data.section.heading ?? "How it works"}
          subtitle={data.section.subheading}
        />
        <ol className="ds-grid-stretch md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="h-full">
              <Card
                className={`h-full rounded-[var(--radius-lg)] border-ink-200/80 bg-gradient-to-br ${stepWashes[index % stepWashes.length]} shadow-none`}
              >
                <CardBody>
                  <span className="ci-eyebrow-pill !mb-2 !text-xs uppercase">
                    {step.number ?? `Step ${index + 1}`}
                  </span>
                  <h3 className="font-heading text-xl font-bold text-ink-950">{step.title}</h3>
                  <p className="mt-2 text-body text-ink-600">{step.description}</p>
                  {step.badge ? (
                    <Badge tone="success" className="mt-4">
                      {step.badge}
                    </Badge>
                  ) : null}
                </CardBody>
              </Card>
            </li>
          ))}
        </ol>
      </Container>
    </SectionShell>
  );
}

export function HowTimeline({ data }: { data: SectionBlockData }) {
  const steps = data.section.steps ?? [];
  return (
    <SectionShell id="how">
      <Container className="max-w-[1200px] py-0">
        <SectionHeading
          title={data.section.heading ?? "How it works"}
          subtitle={data.section.subheading}
        />
        <ol className="relative mx-auto max-w-3xl space-y-6 border-l border-ink-200 pl-6 md:pl-8">
          {steps.map((step) => (
            <li key={step.title} className="relative">
              <span
                className="absolute -left-[calc(0.75rem+1px)] top-1 size-3 rounded-full bg-green-600"
                aria-hidden
              />
              <Card>
                <CardBody>
                  <span className="ci-eyebrow-pill !mb-2">{step.number}</span>
                  <h3 className="font-heading text-xl font-bold text-ink-950">{step.title}</h3>
                  <p className="mt-2 text-body text-ink-600">{step.description}</p>
                </CardBody>
              </Card>
            </li>
          ))}
        </ol>
      </Container>
    </SectionShell>
  );
}