import type { SectionDocument } from "@/sanity/types";
import { Reveal } from "@/components/ui/Reveal";

export function InsightsSection({ section }: { section: SectionDocument }) {
  return (
    <Reveal id="insights" className="scroll-mt-28 border-b border-slate-200/80 bg-white py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="text-center text-3xl font-bold text-slate-900">Insights</h2>

        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {(section.articles ?? []).map((article) => (
            <li
              key={article.title}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm"
            >
              <div
                className="flex aspect-[16/10] items-end bg-gradient-to-br from-teal-800 to-slate-900 p-4"
                aria-hidden
              >
                <span className="text-xs font-semibold uppercase text-teal-100">
                  {article.category}
                </span>
              </div>
              <div className="p-5">
                <p className="text-xs font-semibold uppercase text-teal-700">
                  {article.category}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                  {article.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{article.excerpt}</p>
                <a
                  href={article.href ?? "#"}
                  className="mt-4 inline-block text-sm font-semibold text-teal-800 hover:underline"
                >
                  Read article
                </a>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-10 text-center">
          <a
            href="#insights"
            className="inline-flex rounded-2xl border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-800 hover:border-teal-700"
          >
            Explore all insights
          </a>
        </div>
      </div>
    </Reveal>
  );
}