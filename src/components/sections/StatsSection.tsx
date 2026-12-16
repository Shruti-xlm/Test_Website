import type { SectionDocument } from "@/sanity/types";
import { Reveal } from "@/components/ui/Reveal";

export function StatsSection({ section }: { section: SectionDocument }) {
  return (
    <Reveal className="relative overflow-hidden border-b border-teal-900/30 py-16 sm:py-20">
      <div className="absolute inset-0 bg-gradient-to-r from-teal-950 via-slate-950 to-sky-950" />
      <div
        className="absolute inset-0 opacity-25 xlm-grid-dots"
        style={{ filter: "invert(1)" }}
        aria-hidden
      />
      <div className="xlm-container relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {(section.stats ?? []).map((stat, i) => (
          <div
            key={`${i}-${stat.value ?? ""}-${stat.label ?? ""}`}
            className="text-center sm:border-l sm:border-white/10 sm:pl-6 first:sm:border-0 first:sm:pl-0"
          >
            <p className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {stat.value}
            </p>
            <p className="mt-2 text-sm font-medium text-teal-100/90">{stat.label}</p>
          </div>
        ))}
      </div>
    </Reveal>
  );
}