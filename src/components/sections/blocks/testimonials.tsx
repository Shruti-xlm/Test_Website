"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

type Testimonial = NonNullable<SectionBlockData["section"]["testimonials"]>[number];

function testimonialKey(t: Testimonial, index: number): string {
  return [t.name, t.company, t.quote?.slice(0, 48), String(index)]
    .filter(Boolean)
    .join("|");
}

export function TestimonialsCarousel({ data }: { data: SectionBlockData }) {
  const items = data.section.testimonials ?? [];
  const [idx, setIdx] = useState(0);
  const current = items[idx];
  if (!current) return null;
  return (
    <SectionShell id="customers">
      <Container className="py-0">
        <SectionHeading
          title={data.section.heading ?? "Trusted By|Industry Leaders"}
          subtitle={data.section.subheading}
          eyebrow="Customers"
          accentLast="amber"
          align="center"
        />
        <Card className="mx-auto max-w-3xl">
          <CardBody className="text-center">
            <p className="text-body-lg leading-relaxed text-ink-700">“{current.quote}”</p>
            <TestimonialFooter current={current} />
            <div className="mt-6 flex justify-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setIdx((i) => (i - 1 + items.length) % items.length)}
                aria-label="Previous testimonial"
              >
                Prev
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setIdx((i) => (i + 1) % items.length)}
                aria-label="Next testimonial"
              >
                Next
              </Button>
            </div>
          </CardBody>
        </Card>
        <p className="mt-4 text-center text-caption text-ink-500">
          Illustrative quotes for demo layout — not verified customer endorsements.
        </p>
        <LogoRow logos={data.section.logos ?? []} />
      </Container>
    </SectionShell>
  );
}

export function TestimonialsGrid({ data }: { data: SectionBlockData }) {
  const items = data.section.testimonials ?? [];
  return (
    <SectionShell id="customers">
      <Container className="py-0">
        <SectionHeading
          title={data.section.heading ?? "Customers"}
          subtitle={data.section.subheading}
          eyebrow="Testimonials"
        />
        <ul className="ds-grid-stretch md:grid-cols-2 lg:grid-cols-3">
          {items.map((t, index) => (
            <li key={testimonialKey(t, index)} className="h-full">
              <Card className="h-full">
                <CardBody>
                  <p className="text-body text-ink-700">“{t.quote}”</p>
                  <div className="mt-4">
                    <TestimonialFooter current={t} />
                  </div>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-caption text-ink-500">
          Illustrative quotes for demo layout — not verified customer endorsements.
        </p>
        <LogoRow logos={data.section.logos ?? []} />
      </Container>
    </SectionShell>
  );
}

function TestimonialFooter({ current }: { current: Testimonial }) {
  return (
    <div className="mt-6 flex items-center justify-center gap-3">
      <Avatar label={current.name ?? "?"} />
      <div className="text-left">
        <p className="font-bold text-ink-950">{current.name}</p>
        <p className="text-caption text-ink-500">
          {current.title}
          {current.company ? `, ${current.company}` : ""}
        </p>
      </div>
    </div>
  );
}

function LogoRow({ logos }: { logos: string[] }) {
  if (!logos.length) return null;
  return (
    <ul className="mt-10 flex flex-wrap justify-center gap-3" aria-label="Customer logos">
      {logos.map((logo, index) => (
        <li
          key={`${logo}-${index}`}
          className="rounded-full border border-ink-200/80 bg-white px-4 py-2 text-body-sm font-medium text-ink-500 shadow-sm"
        >
          {logo}
        </li>
      ))}
    </ul>
  );
}