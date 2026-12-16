import { notFound } from "next/navigation";
import { client } from "@/sanity/client";
import {
  ALL_PRODUCTS_QUERY,
  ALL_SECTIONS_QUERY,
  SITE_SETTINGS_QUERY,
} from "@/sanity/queries";
import type { ProductDocument, SectionDocument, SiteSettings } from "@/sanity/types";
import { buildPageWithAi } from "@/lib/build-page-ai";
import { withMockFallback } from "@/lib/mock-content";
import { isPersonalizedRole } from "@/lib/roles";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pickParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const v = params[key];
  return Array.isArray(v) ? v[0] : v;
}

export default async function DebugPlanPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  if (process.env.NODE_ENV !== "development") notFound();

  const sp = await searchParams;
  const role = pickParam(sp, "role");
  const interests = pickParam(sp, "interests")
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const industry = pickParam(sp, "industry");
  const company = pickParam(sp, "company");
  const lookingFor = pickParam(sp, "lookingFor");

  const profile = {
    role: role as import("@/lib/roles").RoleSelectionValue | undefined,
    interests,
    industry,
    company,
    lookingFor,
  };

  const [sections, products, settings] = await Promise.all([
    client.fetch<SectionDocument[]>(ALL_SECTIONS_QUERY).catch(() => []),
    client.fetch<ProductDocument[]>(ALL_PRODUCTS_QUERY).catch(() => []),
    client.fetch<SiteSettings | null>(SITE_SETTINGS_QUERY).catch(() => null),
  ]);

  const data = withMockFallback(settings, sections, products, []);
  const result = await buildPageWithAi(profile, data.sections, data.products, {
    settings: data.settings,
    skipCache: true,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 font-mono text-sm">
      <h1 className="mb-2 font-sans text-2xl font-semibold">Page plan debug</h1>
      <p className="mb-6 font-sans text-body text-ink-600">
        Dev only. Profile role personalized:{" "}
        {isPersonalizedRole(profile.role) ? "yes" : "no"}
        {result.cached ? " · served from cache path disabled (skipCache)" : ""}
      </p>
      <h2 className="mb-2 font-sans text-lg font-medium">Plan JSON</h2>
      <pre className="mb-8 overflow-auto rounded-lg border border-ink-200 bg-surface p-4">
        {JSON.stringify(result.plan ?? null, null, 2)}
      </pre>
      <h2 className="mb-2 font-sans text-lg font-medium">Atoms selected</h2>
      <pre className="mb-8 overflow-auto rounded-lg border border-ink-200 bg-surface p-4">
        {JSON.stringify(result.atomIdsSelected ?? [], null, 2)}
      </pre>
      <h2 className="mb-2 font-sans text-lg font-medium">Atoms used in render</h2>
      <pre className="overflow-auto rounded-lg border border-ink-200 bg-surface p-4">
        {JSON.stringify(result.atomIdsUsed ?? [], null, 2)}
      </pre>
    </div>
  );
}