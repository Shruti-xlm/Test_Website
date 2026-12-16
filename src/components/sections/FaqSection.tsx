import type { SectionDocument } from "@/sanity/types";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";

export function FaqSection({ section }: { section: SectionDocument }) {
  const items = section.faqs ?? [];

  return (
    <Reveal
      id="faq"
      className="xlm-section-pad scroll-mt-28 border-b border-slate-200/60 bg-slate-50/90"
    >
      <div className="xlm-container max-w-3xl">
        <SectionHeader
          eyebrow="FAQ"
          title={section.heading ?? "Common questions"}
          subtitle={section.subheading}
        />
        <div className="divide-y divide-slate-200/90 overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-sm">
          {items.map((item) => (
            <details key={item.question} className="group px-6 py-4">
              <summary className="cursor-pointer list-none font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-4">
                  {item.question}
                  <span
                    className="flex size-8 items-center justify-center rounded-full bg-teal-50 text-lg text-teal-800 transition group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 pb-2 text-sm leading-relaxed text-slate-600">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </Reveal>
  );
}