import { Accordion } from "@/components/ui/Accordion";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SectionShell } from "../SectionShell";
import type { SectionBlockData } from "../types";

export function FaqAccordion({ data }: { data: SectionBlockData }) {
  const items =
    data.section.faqs?.map((f) => ({
      question: f.question ?? "",
      answer: f.answer ?? "",
    })) ?? [];
  return (
    <SectionShell id="faq">
      <Container className="max-w-3xl py-0">
        <SectionHeading title={data.section.heading ?? "FAQ"} subtitle={data.section.subheading} align="center" />
        <Accordion items={items} />
      </Container>
    </SectionShell>
  );
}

export function FaqTwoColumn({ data }: { data: SectionBlockData }) {
  const faqs = data.section.faqs ?? [];
  const mid = Math.ceil(faqs.length / 2);
  const cols = [faqs.slice(0, mid), faqs.slice(mid)];
  return (
    <SectionShell id="faq">
      <Container className="py-0">
        <SectionHeading title={data.section.heading ?? "FAQ"} subtitle={data.section.subheading} />
        <div className="ds-grid-stretch items-start md:grid-cols-2">
          {cols.map((col, i) => (
            <Accordion
              key={i}
              items={col.map((f) => ({
                question: f.question ?? "",
                answer: f.answer ?? "",
              }))}
            />
          ))}
        </div>
      </Container>
    </SectionShell>
  );
}