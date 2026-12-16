"use client";

import { useState } from "react";
import type { SectionDocument } from "@/sanity/types";
import { Reveal } from "@/components/ui/Reveal";

export function CustomersSection({ section }: { section: SectionDocument }) {
  const testimonials = section.testimonials ?? [];
  const [index, setIndex] = useState(0);
  const current = testimonials[index];
  if (!current) return null;

  return (
    <Reveal id="customers" className="scroll-mt-28 border-b border-slate-200/80 bg-slate-50 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="text-center text-3xl font-bold text-slate-900">Trusted by</h2>

        <ul
          className="mt-10 flex flex-wrap items-center justify-center gap-6 opacity-80"
          aria-label="Customer logos"
        >
          {(section.logos ?? []).map((name) => (
            <li
              key={name}
              className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600"
            >
              {name}
            </li>
          ))}
        </ul>

        <article className="mx-auto mt-12 max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 shadow-lg">
          <blockquote className="text-lg leading-relaxed text-slate-700">
            “{current.quote}”
          </blockquote>
          <footer className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-slate-900">{current.name}</p>
              <p className="text-sm text-slate-600">
                {current.title}, {current.company}
              </p>
            </div>
            {testimonials.length > 1 && (
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Previous testimonial"
                  onClick={() =>
                    setIndex((i) => (i - 1 + testimonials.length) % testimonials.length)
                  }
                  className="rounded-lg border border-slate-300 px-3 py-1 text-sm"
                >
                  Prev
                </button>
                <button
                  type="button"
                  aria-label="Next testimonial"
                  onClick={() => setIndex((i) => (i + 1) % testimonials.length)}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-sm"
                >
                  Next
                </button>
              </div>
            )}
          </footer>
        </article>
      </div>
    </Reveal>
  );
}