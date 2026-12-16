import Image from "next/image";
import type { AiGreeting, SectionDocument } from "@/sanity/types";
import { urlFor } from "@/sanity/image";
import { Reveal } from "@/components/ui/Reveal";

export function HeroSection({
  section,
  greeting,
}: {
  section: SectionDocument;
  greeting?: AiGreeting | null;
}) {
  const heading = greeting?.headline ?? section.heading;
  const subheading = greeting?.intro ?? section.subheading;
  const imageUrl = section.image
    ? urlFor(section.image).width(960).height(720).fit("crop").url()
    : null;

  return (
    <Reveal
      id="home"
      className="xlm-section-pad relative overflow-hidden border-b border-slate-200/60"
    >
      <div className="xlm-grid-dots absolute inset-0 opacity-40" aria-hidden />
      <div className="xlm-container relative grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-7">
          <p className="xlm-eyebrow">
            <span className="size-1.5 rounded-full bg-teal-500" aria-hidden />
            GxP AI automation
          </p>
          <h1 className="xlm-heading-xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 bg-clip-text text-transparent">
            {heading ?? "Streamline GxP Processes Using AI"}
          </h1>
          <p className="xlm-lead max-w-xl">{subheading}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            {section.ctaPrimary?.label && (
              <a
                href={section.ctaPrimary.href ?? "#contact"}
                className="xlm-btn-primary"
              >
                {section.ctaPrimary.label}
              </a>
            )}
            {section.ctaSecondary?.label && (
              <a
                href={section.ctaSecondary.href ?? "#products"}
                className="xlm-btn-secondary"
              >
                {section.ctaSecondary.label}
              </a>
            )}
          </div>
          <ul className="flex flex-wrap gap-4 pt-2 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-teal-500" />
              Validation-ready
            </li>
            <li className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-sky-500" />
              Always-on monitoring
            </li>
          </ul>
        </div>

        <div className="relative lg:pl-4">
          <div
            className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-teal-400/20 via-sky-400/10 to-transparent blur-2xl"
            aria-hidden
          />
          {imageUrl ? (
            <div className="relative aspect-[5/4] overflow-hidden rounded-3xl border border-white/60 bg-white shadow-2xl shadow-slate-900/10">
              <Image
                src={imageUrl}
                alt=""
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />
            </div>
          ) : (
            <div
              className="relative flex aspect-[5/4] flex-col justify-end overflow-hidden rounded-3xl border border-teal-900/20 bg-gradient-to-br from-teal-950 via-slate-900 to-sky-950 p-8 shadow-2xl"
              aria-hidden
            >
              <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent,rgba(255,255,255,0.06))]" />
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-200/90">
                Continuous Intelligence
              </p>
              <p className="mt-3 text-2xl font-semibold text-white">
                Assess · Automate · Manage
              </p>
              <p className="mt-4 text-sm text-slate-300">
                Modular AI for validation, monitoring, and audits.
              </p>
            </div>
          )}
        </div>
      </div>
    </Reveal>
  );
}