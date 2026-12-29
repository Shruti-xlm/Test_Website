"use client";

import { useState } from "react";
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
    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-lg text-blue-700">
      {emoji}
    </span>
  );
}

function ProductTile({ product, featured }: { product: ProductDocument; featured?: boolean }) {
  return (
    <Card className={`h-full min-h-[14rem] ${featured ? "border-blue-200 bg-gradient-to-br from-blue-50 to-ink-50" : ""}`}>
      <CardBody className="flex h-full min-h-[14rem] flex-col gap-4">
        <div className="flex items-start gap-3">
          <IconTile emoji={product.icon ?? "◆"} />
          <div>
            <Badge tone="info" className="mb-2">
              {product.code}
            </Badge>
            <h3 className="font-heading text-card-title font-bold text-ink-950">{product.name}</h3>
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
        <a
          href="#contact"
          className="group mt-auto inline-flex items-center gap-1 text-sm font-semibold text-ink-950 transition-ui hover:text-primary"
        >
          Explore
          <span className="transition-ui group-hover:translate-x-0.5" aria-hidden>
            →
          </span>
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
    <Card id={product._id} className="h-full border-blue-200 bg-gradient-to-br from-blue-50 to-ink-50 shadow-sm">
      <CardBody className="flex h-full flex-col gap-4 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <IconTile emoji={product.icon ?? "◆"} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Badge tone="info">{product.code}</Badge>
            </div>
            <h3 className="font-heading text-2xl font-bold tracking-tight text-ink-950">
              {product.name}
            </h3>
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
          className="group mt-auto inline-flex items-center gap-1 text-sm font-semibold text-ink-950 transition-ui hover:text-primary"
        >
          Explore
          <span className="transition-ui group-hover:translate-x-0.5" aria-hidden>
            →
          </span>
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
      <Container className="max-w-[1200px] py-0">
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
      <Container className="max-w-[1200px] py-0">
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
      <Container className="max-w-[1200px] py-0">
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

export function ProductsTabs({ data }: { data: SectionBlockData }) {
  const products = data.products ?? [];
  const [activeId, setActiveId] = useState(products[0]?._id ?? "");
  const active = products.find((p) => p._id === activeId) ?? products[0];
  if (!active) return null;

  return (
    <SectionShell id="products">
      <Container className="max-w-[1200px] py-0">
        <SectionHeading
          eyebrow="AI Apps"
          title={data.section.heading ?? "AI Apps for GxP Operations"}
          subtitle={data.section.subheading}
        />
        <div className="flex gap-2 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {products.map((p) => {
            const selected = p._id === active._id;
            return (
              <button
                key={p._id}
                type="button"
                onClick={() => setActiveId(p._id)}
                className={`shrink-0 rounded-full border px-4 py-2.5 text-left text-sm font-medium transition-ui ${
                  selected
                    ? "border-blue-200 bg-blue-50 text-blue-800 shadow-sm"
                    : "border-ink-200 bg-surface text-ink-600 hover:border-blue-200 hover:bg-ink-50"
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
        <Card className="mt-6 border-ink-200/80 shadow-sm">
          <CardBody className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-8">
            <div className="flex-1">
              <Badge tone="info">{active.code}</Badge>
              <h3 className="mt-3 font-heading text-2xl font-bold tracking-tight text-ink-950">
                {active.name}
              </h3>
              <p className="mt-3 text-body-lg leading-relaxed text-ink-600">{active.shortValue}</p>
              <ul className="mt-4 space-y-2 text-body-sm text-ink-700">
                {(active.bullets ?? []).map((b) => (
                  <li key={b} className="flex gap-2">
                    <span className="text-green-700" aria-hidden>
                      ✓
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
              <a
                href="#contact"
                className="group mt-6 inline-flex items-center gap-1 text-sm font-semibold text-ink-950 transition-ui hover:text-primary"
              >
                Explore {active.code}
                <span className="transition-ui group-hover:translate-x-0.5" aria-hidden>
                  →
                </span>
              </a>
            </div>
            <div className="flex shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-ink-100 bg-gradient-to-br from-blue-50 to-ink-50 p-8 lg:w-72">
              <IconTile emoji={active.icon ?? "◆"} />
            </div>
          </CardBody>
        </Card>
      </Container>
    </SectionShell>
  );
}

export function ProductsList({ data }: { data: SectionBlockData }) {
  const products = data.products ?? [];
  return (
    <SectionShell id="products">
      <Container className="max-w-[1200px] py-0">
        <SectionHeading title={data.section.heading ?? "Products"} subtitle={data.section.subheading} />
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-[var(--radius-md)] border border-ink-200 bg-surface shadow-sm">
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