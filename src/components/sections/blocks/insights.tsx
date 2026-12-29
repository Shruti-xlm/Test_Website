import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { scrollToProductAnchor } from "@/lib/product-anchor";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

export function InsightsCompanyInsight({ data }: { data: SectionBlockData }) {
  const block = data.companyInsight;
  if (!block?.cards?.length && !block?.verifiedContext) return null;

  const ctx = block.verifiedContext;

  return (
    <SectionShell id="insights" className="bg-ink-50/50">
      <Container className="max-w-[1200px] py-0">
        <SectionHeading
          title={
            block.sectionTitle ||
            data.section.heading ||
            "Suggested personalized experience"
          }
          subtitle={block.summary || data.section.subheading}
        />

        {ctx ? (
          <Card className="mb-6 border-primary/25 bg-surface shadow-[var(--shadow-1)]">
            <CardBody className="space-y-2">
              <p className="text-micro font-bold uppercase tracking-wider text-ink-500">
                Company context
              </p>
              <h3 className="text-card-title font-bold text-ink-950">{ctx.headline}</h3>
              {ctx.summary ? (
                <p className="text-body leading-relaxed text-ink-700">{ctx.summary}</p>
              ) : null}
              {ctx.sourceUrl && ctx.sourceUrl !== "#" ? (
                <p className="text-caption text-ink-500">
                  <a
                    href={ctx.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary hover:underline"
                  >
                    {ctx.sourceTitle || "Public source"} →
                  </a>
                  {ctx.date ? ` · ${ctx.date}` : ""}
                </p>
              ) : null}
            </CardBody>
          </Card>
        ) : null}

        {block.cards.length > 0 ? (
          <>
            <p className="mb-3 text-micro font-bold uppercase tracking-wider text-ink-500">
              Explore relevant solutions
            </p>
            <ul className="ds-grid-stretch gap-4 md:grid-cols-2">
              {block.cards.map((card, index) => (
                <li
                  key={`${card.productCode ?? card.productName ?? "card"}-${index}`}
                  className="ds-animate-rise list-none"
                >
                  <Card className="h-full border-primary/20 bg-surface shadow-[var(--shadow-1)]">
                    <CardBody className="flex h-full flex-col gap-3">
                      <div>
                        <Badge tone="info">
                          {card.productCode ? `${card.productCode} · ` : ""}
                          {card.productName ?? card.productCode}
                        </Badge>
                        {card.productDescription ? (
                          <p className="mt-2 text-body-sm text-ink-600">{card.productDescription}</p>
                        ) : null}
                      </div>
                      {card.why ? (
                        <div className="mt-auto border-t border-ink-100 pt-3">
                          <p className="text-body-sm font-semibold text-ink-800">Why explore</p>
                          <p className="mt-1 text-body text-ink-700">{card.why}</p>
                          {card.productAnchor?.startsWith("#") ? (
                            <button
                              type="button"
                              className="mt-3 text-body-sm font-bold text-primary hover:underline"
                              onClick={() => scrollToProductAnchor(card.productAnchor!)}
                            >
                              {card.ctaLabel ?? "Explore solution"} →
                            </button>
                          ) : (
                            <ButtonLink href="#products" size="sm" className="mt-3">
                              {card.ctaLabel ?? "Explore solution"}
                            </ButtonLink>
                          )}
                        </div>
                      ) : null}
                    </CardBody>
                  </Card>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <p className="mt-4 text-micro text-ink-500">
          Based on verified public sources. Recommendations are exploratory—not confirmed requirements.
        </p>
      </Container>
    </SectionShell>
  );
}

export function InsightsCards({ data }: { data: SectionBlockData }) {
  const articles = data.section.articles ?? [];
  return (
    <SectionShell id="insights">
      <Container className="py-0">
        <SectionHeading
          eyebrow="Insights"
          title={data.section.heading ?? "Insights From|Industry Experts"}
          subtitle={data.section.subheading}
          accentLast="violet"
        />
        <ul className="ds-grid-stretch md:grid-cols-3">
          {articles.map((a) => (
            <li key={a.title} className="h-full">
              <Card className="h-full">
                <CardBody>
                  <Badge tone="info">{a.category}</Badge>
                  <h3 className="mt-3 text-card-title font-bold">{a.title}</h3>
                  <p className="mt-2 text-body text-ink-600">{a.excerpt}</p>
                  <a
                    href={a.href ?? "#"}
                    className="mt-4 inline-block text-xs font-semibold uppercase tracking-wide text-ink-950 transition-ui hover:text-primary"
                  >
                    READ MORE →
                  </a>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}

export function InsightsFeatured({ data }: { data: SectionBlockData }) {
  const articles = data.section.articles ?? [];
  const [featured, ...rest] = articles;
  return (
    <SectionShell id="insights">
      <Container className="py-0">
        <SectionHeading
          title={data.section.heading ?? "Insights"}
          subtitle={data.section.subheading}
          eyebrow="Featured"
        />
        {featured && (
          <Card className="max-w-4xl border-primary bg-blue-50">
            <CardBody>
              <Badge tone="info">{featured.category}</Badge>
              <h3 className="mt-3 font-heading text-2xl font-bold tracking-tight text-ink-950">
                {featured.title}
              </h3>
              <p className="mt-3 max-w-2xl text-body-lg text-ink-600">{featured.excerpt}</p>
            </CardBody>
          </Card>
        )}
        <ul className="ds-grid-stretch sm:grid-cols-2">
          {rest.map((a) => (
            <li key={a.title} className="h-full">
              <Card className="h-full">
                <CardBody>
                  <h3 className="font-bold text-ink-950">{a.title}</h3>
                  <p className="mt-2 text-body-sm text-ink-600">{a.excerpt}</p>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}