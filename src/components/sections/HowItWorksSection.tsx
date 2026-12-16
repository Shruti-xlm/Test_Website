import type { SectionDocument } from "@/sanity/types";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";

export function HowItWorksSection({ section }: { section: SectionDocument }) {
  return (
    <Reveal
      id="how"
      className="xlm-section-pad scroll-mt-28 border-b border-slate-200/60 bg-slate-50/80"
    >
      <div className="xlm-container">
        <SectionHeader
          eyebrow="How it works"
          title={section.heading ?? "From data to validated action"}
          subtitle={section.subheading}
        />

        <ol className="relative grid gap-6 md:grid-cols-3 md:gap-8">
          <div
            className="pointer-events-none absolute left-0 right-0 top-[3.25rem] hidden h-px bg-gradient-to-r from-transparent via-teal-300 to-transparent md:block"
            aria-hidden
          />
          {(section.steps ?? []).map((step) => (
            <li
              key={step.title}
              className="relative rounded-3xl border border-white/80 bg-white/90 p-8 shadow-sm shadow-slate-900/[0.04] backdrop-blur-sm"
            >
              <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-800 to-teal-950 text-sm font-bold text-white shadow-md shadow-teal-900/20">
                {step.number}
              </span>
              <h3 className="mt-5 text-xl font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {step.description}
              </p>
              {step.badge && (
                <span className="mt-5 inline-flex rounded-full border border-teal-200 bg-teal-50/90 px-3 py-1 text-xs font-semibold text-teal-900">
                  {step.badge}
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </Reveal>
  );
}