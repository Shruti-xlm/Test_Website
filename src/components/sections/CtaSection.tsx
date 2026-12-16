import type { SectionDocument } from "@/sanity/types";
import { Reveal } from "@/components/ui/Reveal";

export function CtaSection({ section }: { section: SectionDocument }) {
  return (
    <Reveal className="relative overflow-hidden border-b border-teal-900/20 py-20 sm:py-24">
      <div className="absolute inset-0 bg-gradient-to-br from-teal-900 via-teal-950 to-sky-950" />
      <div
        className="absolute -right-24 -top-24 size-80 rounded-full bg-teal-400/20 blur-3xl"
        aria-hidden
      />
      <div className="xlm-container relative max-w-3xl text-center">
        <p className="xlm-eyebrow border-teal-400/30 bg-white/10 text-teal-50">
          Get started
        </p>
        <h2 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {section.heading ?? "See Continuous Intelligence on your process"}
        </h2>
        {section.subheading && (
          <p className="mx-auto mt-4 max-w-xl text-base text-teal-100/90 sm:text-lg">
            {section.subheading}
          </p>
        )}
        {section.ctaPrimary?.label && (
          <a
            href={section.ctaPrimary.href ?? "#contact"}
            className="mt-10 inline-flex rounded-2xl bg-white px-8 py-3.5 text-sm font-semibold text-teal-950 shadow-xl shadow-black/20 transition hover:bg-teal-50"
          >
            {section.ctaPrimary.label}
          </a>
        )}
      </div>
    </Reveal>
  );
}