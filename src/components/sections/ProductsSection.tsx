import type { ProductDocument, SectionDocument } from "@/sanity/types";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";

export function ProductsSection({
  section,
  products,
}: {
  section: SectionDocument;
  products: ProductDocument[];
}) {
  return (
    <Reveal
      id="products"
      className="xlm-section-pad scroll-mt-28 border-b border-slate-200/60 bg-white/60"
    >
      <div className="xlm-container">
        <SectionHeader
          eyebrow="Product suite"
          title={section.heading ?? "Products"}
          subtitle={section.subheading}
        />

        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product, index) => (
            <li
              key={product._id}
              className={`xlm-card group flex flex-col p-7 ${
                index < 2
                  ? "ring-2 ring-teal-200/80 ring-offset-2 ring-offset-white"
                  : ""
              }`}
            >
              <div className="flex items-start gap-4">
                <span
                  className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-sky-50 text-2xl shadow-inner ring-1 ring-teal-100/80 transition group-hover:scale-105"
                  aria-hidden
                >
                  {product.icon ?? "📦"}
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">
                    {product.code}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">
                    {product.name}
                  </h3>
                </div>
              </div>
              <p className="mt-5 text-sm leading-relaxed text-slate-600">
                {product.shortValue}
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                {(product.bullets ?? []).slice(0, 3).map((bullet) => (
                  <li key={bullet} className="flex gap-2.5">
                    <span
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-600"
                      aria-hidden
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              <a
                href="#contact"
                className="mt-auto inline-flex items-center gap-1 pt-7 text-sm font-semibold text-teal-800 transition hover:gap-2"
              >
                Learn more
                <span aria-hidden>→</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}