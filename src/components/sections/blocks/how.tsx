import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

export function HowSteps({ data }: { data: SectionBlockData }) {
  const steps = data.section.steps ?? [];
  return (
    <SectionShell id="how">
      <Container className="py-0">
        <SectionHeading title={data.section.heading ?? "How it works"} subtitle={data.section.subheading} />
        <ol className="ds-grid-stretch md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.title} className="h-full">
              <Card className="h-full">
                <CardBody>
                  <p className="ds-eyebrow text-primary">{step.number}</p>
                  <h3 className="mt-3 text-card-title font-bold">{step.title}</h3>
                  <p className="mt-2 text-body text-ink-600">{step.description}</p>
                  {step.badge && (
                    <Badge tone="success" className="mt-4">
                      {step.badge}
                    </Badge>
                  )}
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
      <Container className="py-0">
        <SectionHeading title={data.section.heading ?? "How it works"} subtitle={data.section.subheading} />
        <ol className="relative mx-auto max-w-3xl space-y-6 border-l border-ink-200 pl-6 md:pl-8">
          {steps.map((step) => (
            <li key={step.title} className="relative">
              <span
                className="absolute -left-[calc(0.75rem+1px)] top-1 size-3 rounded-xs bg-accent"
                aria-hidden
              />
              <Card>
                <CardBody>
                  <p className="ds-eyebrow text-ink-400">{step.number}</p>
                  <h3 className="text-card-title font-bold">{step.title}</h3>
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