import { BlockRenderer, SECTION_REGISTRY } from "@/components/sections";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { Accordion } from "@/components/ui/Accordion";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { SECTION_ORDER, type SectionKind } from "@/sanity/types";
import { sampleBlock } from "@/lib/design-system-samples";

const swatches = [
  "primary",
  "secondary",
  "accent",
  "ink-50",
  "ink-200",
  "ink-500",
  "ink-950",
  "success",
  "warning",
  "error",
] as const;

export default function DesignSystemPage() {
  return (
    <div className="pb-20">
      <Container>
        <header className="border-b border-ink-200 pb-10">
          <p className="ds-eyebrow text-ink-500">Internal</p>
          <h1 className="ds-page-title mt-2 text-ink-950">Design system</h1>
          <p className="mt-3 max-w-2xl text-body-lg text-ink-500">
            Tokens, UI primitives, and marketing section variants. Fictional demo content only.
          </p>
        </header>

        <section className="mt-12">
          <h2 className="ci-section-title text-ink-950">Color tokens</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {swatches.map((token) => (
              <li key={token}>
                <Card>
                  <div className={`h-16 rounded-t-sm bg-${token} border-b border-ink-200`} style={{ background: `var(--color-${token === "primary" ? "primary" : token === "secondary" ? "secondary" : token === "accent" ? "accent" : token === "success" ? "success" : token === "warning" ? "warning" : token === "error" ? "error" : token})` }} />
                  <CardBody>
                    <p className="text-caption font-bold">{token}</p>
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="ci-section-title text-ink-950">Type scale</h2>
          <div className="mt-6 space-y-3 rounded-[var(--radius-md)] border border-ink-200 bg-surface p-6 shadow-sm">
            <p className="ds-page-title">Page title / General Sans 800</p>
            <p className="font-heading text-section-title font-extrabold tracking-tight">
              Section title
            </p>
            <p className="text-body-lg">Body large</p>
            <p className="text-body">Body default</p>
            <p className="ds-eyebrow text-ink-500">Eyebrow label</p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="ci-section-title text-ink-950">UI components</h2>
          <Card className="mt-6">
            <CardHeader eyebrow="Controls" title="States" />
            <CardBody className="flex flex-wrap items-center gap-3">
              <Button size="sm">Primary sm</Button>
              <Button size="md">Primary md</Button>
              <Button size="lg">Primary lg</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Badge tone="success">Success</Badge>
              <Badge tone="warning">Warning</Badge>
              <Input placeholder="Input" className="max-w-xs" aria-label="Sample input" />
              <Avatar label="Alex Kim" />
              <Icon>◎</Icon>
              <Skeleton className="h-8 w-24" />
            </CardBody>
          </Card>
          <Accordion
            className="mt-4"
            items={[{ question: "Sample accordion", answer: "Keyboard-friendly details element." }]}
          />
        </section>
      </Container>

      {[...SECTION_ORDER].map((kind) => (
        <section key={kind} className="mt-16 border-t border-ink-200 pt-12">
          <Container className="pb-0">
            <h2 className="ci-section-title capitalize text-ink-950">{kind}</h2>
            <p className="mt-2 text-body text-ink-500">
              Variants: {(SECTION_REGISTRY[kind] as readonly string[]).join(", ")}
            </p>
          </Container>
          {(SECTION_REGISTRY[kind] as readonly string[]).map((variant) => (
            <div key={variant} className="mt-8 border-t border-ink-100">
              <Container className="py-4">
                <p className="ds-eyebrow text-primary">
                  {kind} · {variant}
                </p>
              </Container>
              <BlockRenderer kind={kind} variant={variant} data={sampleBlock(kind)} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}