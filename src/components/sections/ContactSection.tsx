"use client";

import type { SectionDocument, SiteSettings } from "@/sanity/types";
import { Reveal } from "@/components/ui/Reveal";

export function ContactSection({
  section,
  offices,
}: {
  section: SectionDocument;
  offices: SiteSettings["offices"];
}) {
  return (
    <Reveal id="contact" className="xlm-section-pad scroll-mt-28 bg-white">
      <div className="xlm-container">
        <p className="xlm-eyebrow">Contact</p>
        <h2 className="xlm-heading-lg mt-4">
          {section.heading ?? "Let's talk about your GxP goals"}
        </h2>

        <h3 className="sr-only">Offices</h3>
        <div className="mt-12 grid gap-10 lg:grid-cols-2">
          <ul className="space-y-4">
            {(offices ?? []).map((office) => (
              <li
                key={office.name}
                className="xlm-card p-6"
              >
                <p className="font-semibold text-slate-900">{office.name}</p>
                <p className="mt-2 text-sm whitespace-pre-line text-slate-600">
                  {office.address}
                </p>
                {office.phone && (
                  <a
                    href={`tel:${office.phone.replace(/\s/g, "")}`}
                    className="mt-3 inline-block text-sm font-semibold text-teal-800"
                  >
                    {office.phone}
                  </a>
                )}
              </li>
            ))}
          </ul>

          <form
            className="xlm-card p-6"
            onSubmit={(e) => e.preventDefault()}
            aria-label="Contact form (demo UI only)"
          >
            <p className="text-sm text-slate-500">Demo form — not submitted.</p>
            <label className="mt-4 block text-sm font-medium text-slate-800">
              Name
              <input
                type="text"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                autoComplete="name"
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-slate-800">
              Work email
              <input
                type="email"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                autoComplete="email"
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-slate-800">
              Message
              <textarea
                rows={4}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              className="mt-6 w-full rounded-2xl bg-teal-900 py-3 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Send message
            </button>
          </form>
        </div>
      </div>
    </Reveal>
  );
}