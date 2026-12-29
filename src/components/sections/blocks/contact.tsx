"use client";

import { Card, CardBody } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

export function ContactOfficesPlusForm({ data }: { data: SectionBlockData }) {
  const offices = data.offices ?? [];
  return (
    <SectionShell id="contact">
      <Container className="py-0">
        <SectionHeading
          title={data.section.heading ?? "Contact"}
          subtitle={data.section.subheading}
        />
        <div className="ds-grid-stretch items-start lg:grid-cols-2">
          <ul className="space-y-4">
            {offices.map((office) => (
              <li key={office.name}>
                <Card>
                  <CardBody>
                    <p className="font-bold text-ink-950">{office.name}</p>
                    <p className="mt-2 whitespace-pre-line text-body text-ink-600">{office.address}</p>
                    {office.phone && (
                      <a href={`tel:${office.phone.replace(/\s/g, "")}`} className="mt-2 inline-block text-body-sm font-bold text-primary">
                        {office.phone}
                      </a>
                    )}
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
          <form
            className="rounded-[var(--radius-md)] border border-ink-200 bg-surface p-6 shadow-sm lg:p-8"
            onSubmit={(e) => e.preventDefault()}
            aria-label="Contact form (demo only)"
          >
            <p className="text-caption text-ink-500">Demo form — not submitted.</p>
            <label className="mt-4 block text-[0.8125rem] font-medium text-ink-700">
              Name
              <Input className="mt-1" name="name" autoComplete="name" />
            </label>
            <label className="mt-4 block text-[0.8125rem] font-medium text-ink-700">
              Work email
              <Input className="mt-1" type="email" name="email" autoComplete="email" />
            </label>
            <label className="mt-4 block text-[0.8125rem] font-medium text-ink-700">
              Message
              <Input className="mt-1" name="message" />
            </label>
          </form>
        </div>
      </Container>
    </SectionShell>
  );
}