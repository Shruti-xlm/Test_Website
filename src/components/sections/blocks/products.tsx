import { Badge } from "@/components/ui/Badge";
import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ProductDocument } from "@/sanity/types";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

function clampWordsText(text: string, max: number): string {
  return text.split(/\s+/).filter(Boolean).slice(0, max).join(" ");
}

function IconTile({ emoji }: { emoji: string }) {
  return (
    <span className="inline-flex size-12 items-center justify-center rounded-xs border border-ink-200 bg-surface text-xl">
      {emoji}
    </span>
  );
}

function ProductTile({ product, featured }: { product: ProductDocument; featured?: boolean }) {
  return (
    <Card className={`h-full min-h-[14rem] ${featured ? "border-primary bg-blue-50" : ""}`}>
      <CardBody className="flex h-full min-h-[14rem] flex-col gap-4">
        <div className="flex items-start gap-3">
          <IconTile emoji={product.icon ?? "◆"} />
          <div>
            <p className="ds-eyebrow text-ink-400">{product.code}</p>
            <h3 className="text-card-title font-bold text-ink-950">{product.name}</h3>
          </div>
        </div>
        <p className="text-body text-ink-600">{product.shortValue}</p>
        <ul className="space-y-2 text-body-sm text-ink-700">
          {(product.bullets ?? []).slice(0, 3).map((b) => (
            <li key={b} className="flex gap-2">
              <span className="text-primary" aria-hidden>
                •
              </span>
              {b}
            </li>
          ))}
        </ul>
        <a href="#contact" className="mt-auto text-body-sm font-bold text-primary hover:underline">
          Learn more →
        </a>
      </CardBody>
    </Card>
  );
}

function FeaturedProductCard({
  product,
  blurb,
}: {
  product: ProductDocument;
  blurb?: string;
}) {
  const body = blurb ? clampWordsText(blurb, 22) : product.shortValue;
  return (
    <Card id={product._id} className="h-full border-primary bg-blue-50 shadow-elevated">
      <CardBody className="flex h-full flex-col gap-4 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <IconTile emoji={product.icon ?? "◆"} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Badge tone="info">{product.code}</Badge>
            </div>
            <h3 className="text-section-title font-bold text-ink-950">{product.name}</h3>
            <p className="mt-2 text-body-lg text-ink-700">{body}</p>
          </div>
        </div>
        <ul className="grid gap-2 text-body-sm text-ink-800 sm:grid-cols-2">
          {(product.bullets ?? []).slice(0, 3).map((b) => (
            <li key={b} className="flex gap-2">
              <span className="font-bold text-primary" aria-hidden>
                •
              </span>
              {b}
            </li>
          ))}
        </ul>
        <a
          href="#contact"
          className="mt-auto inline-flex text-body font-bold text-primary hover:underline"
        >
          Learn more →
        </a>
      </CardBody>
    </Card>
  );
}

function CompactProductCard({ product }: { product: ProductDocument }) {
  return (
    <Card className="h-full">
      <CardBody className="flex h-full flex-col gap-2 p-4">
        <p className="text-body-sm font-bold text-ink-950">{product.name}</p>
        <p className="text-body-sm text-ink-600 line-clamp-2">{product.shortValue}</p>
        <p className="mt-auto text-micro font-bold text-ink-400">{product.code}</p>
      </CardBody>
    </Card>
  );
}

export function ProductsFeatured({ data }: { data: SectionBlockData }) {
  const products = data.products ?? [];
  const featuredIds = new Set(
    data.featuredProductIds?.length
      ? data.featuredProductIds
      : products.slice(0, 2).map((p) => p._id),
  );
  const featured = products.filter((p) => featuredIds.has(p._id));
  const alsoExplore = products.filter((p) => !featuredIds.has(p._id));
  const blurbs = data.productBlurbs ?? {};

  return (
    <SectionShell id="products">
      <Container className="py-0">
        <SectionHeading
          title={data.section.heading ?? "Products"}
          subtitle={data.section.subheading}
        />
        {data.roleLabel && (
          <p className="mb-6">
            <Badge tone="info">Recommended for {data.roleLabel}</Badge>
          </p>
        )}
        <ul className="ds-grid-stretch mb-10 sm:grid-cols-2">
          {featured.map((p) => (
            <li key={p._id}>
              <FeaturedProductCard product={p} blurb={blurbs[p._id]} />
            </li>
          ))}
        </ul>
        {alsoExplore.length > 0 && (
          <>
            <h3 className="mb-4 text-body font-bold text-ink-800">Also explore</h3>
            <ul className="ds-grid-stretch sm:grid-cols-2 xl:grid-cols-4">
              {alsoExplore.map((p) => (
                <li key={p._id}>
                  <CompactProductCard product={p} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Container>
    </SectionShell>
  );
}

export function ProductsGrid({ data }: { data: SectionBlockData }) {
  const products = data.products ?? [];
  return (
    <SectionShell id="products">
      <Container className="py-0">
        <SectionHeading title={data.section.heading ?? "Products"} subtitle={data.section.subheading} />
        <ul className="ds-grid-stretch sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <li key={p._id}>
              <ProductTile product={p} />
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}

export function ProductsFeaturedPlusGrid({ data }: { data: SectionBlockData }) {
  const products = data.products ?? [];
  const [featured, ...rest] = products;
  return (
    <SectionShell id="products">
      <Container className="py-0">
        <SectionHeading
          eyebrow="Recommended"
          title={data.section.heading ?? "Products"}
          subtitle={data.section.subheading}
        />
        {featured && (
          <div className="max-w-3xl">
            <ProductTile product={featured} featured />
          </div>
        )}
        <ul className="ds-grid-stretch sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <li key={p._id}>
              <ProductTile product={p} />
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}

export function ProductsList({ data }: { data: SectionBlockData }) {
  const products = data.products ?? [];
  return (
    <SectionShell id="products">
      <Container className="py-0">
        <SectionHeading title={data.section.heading ?? "Products"} subtitle={data.section.subheading} />
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-sm border border-ink-200 bg-surface">
          {products.map((p) => (
            <li key={p._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <IconTile emoji={p.icon ?? "◆"} />
                <div>
                  <p className="font-bold text-ink-950">{p.name}</p>
                  <p className="text-body-sm text-ink-500">{p.shortValue}</p>
                </div>
              </div>
              <Badge tone="info">{p.code}</Badge>
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}