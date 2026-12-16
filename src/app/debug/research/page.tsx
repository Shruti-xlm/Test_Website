import { notFound } from "next/navigation";
import { runCompanyResearchWithDebug } from "@/lib/company-research";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pickParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const v = params[key];
  return Array.isArray(v) ? v[0] : v;
}

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function DebugResearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  if (process.env.NODE_ENV !== "development") notFound();

  const sp = await searchParams;
  const company = pickParam(sp, "company")?.trim();
  const domain = pickParam(sp, "domain")?.trim() ?? null;
  const refresh = pickParam(sp, "refresh") === "1";

  if (!company) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 font-mono text-sm">
        <p>Use ?company=Acme&amp;domain=acme.com&amp;refresh=1</p>
      </div>
    );
  }

  const trace = await runCompanyResearchWithDebug({
    company,
    companyDomain: domain,
    skipCache: refresh,
  });

  const { result } = trace;

  const headline =
    result.reason === "search_unavailable" || result.reason === "quota"
      ? "Company lookup is temporarily unavailable (search or API quota)."
      : !result.companyFound
        ? "No verified public news found."
        : "Company research result";

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 font-mono text-sm">
      <h1 className="font-sans text-2xl font-semibold">Company research debug</h1>
      <p className="font-sans text-body text-ink-600">
        Provider: <strong>{trace.provider}</strong>
        {refresh ? " (cache bypassed)" : ""}
      </p>
      <p
        className={
          result.reason === "search_unavailable" || result.reason === "quota"
            ? "rounded-lg border border-warning bg-warning-bg px-4 py-3 font-sans text-body text-warning"
            : "font-sans text-body text-ink-700"
        }
      >
        {headline}
      </p>

      {trace.provider === "tavily" ? (
        <>
          <section>
            <h2 className="mb-2 font-sans text-lg font-semibold">Raw Tavily (titles + URLs)</h2>
            <pre className="overflow-auto rounded-lg border border-ink-200 bg-surface p-4">
              {JSON.stringify(trace.rawTavily, null, 2)}
            </pre>
          </section>
          <section>
            <h2 className="mb-2 font-sans text-lg font-semibold">After filters</h2>
            <pre className="overflow-auto rounded-lg border border-ink-200 bg-surface p-4">
              {JSON.stringify(trace.filtered, null, 2)}
            </pre>
          </section>
          <section>
            <h2 className="mb-2 font-sans text-lg font-semibold">Confidence</h2>
            <p className="font-sans text-body text-ink-700">
              {trace.confidence ?? trace.result.confidence ?? "n/a"}
              {trace.latencyMs != null ? ` · ${trace.latencyMs}ms` : ""}
              {trace.fallbackReason ? ` · fallback: ${trace.fallbackReason}` : ""}
            </p>
          </section>
          <section>
            <h2 className="mb-2 font-sans text-lg font-semibold">Final signals</h2>
            <pre className="overflow-auto rounded-lg border border-ink-200 bg-surface p-4">
              {JSON.stringify(trace.finalSignals, null, 2)}
            </pre>
          </section>
        </>
      ) : null}

      {result.insight?.internalEvidence ? (
        <section>
          <h2 className="mb-2 font-sans text-lg font-semibold">
            Internal evidence (not shown to visitors)
          </h2>
          <pre className="overflow-auto rounded-lg border border-ink-200 bg-surface p-4">
            {JSON.stringify(result.insight.internalEvidence, null, 2)}
          </pre>
          <p className="mt-2 font-sans text-caption text-ink-600">
            Visitor copy: {result.insight.opportunityMessage ?? result.opener ?? "—"}
          </p>
        </section>
      ) : null}

      <section>
        <h2 className="mb-2 font-sans text-lg font-semibold">API result</h2>
        <pre className="overflow-auto rounded-lg border border-ink-200 bg-surface p-4">
          {JSON.stringify(result, null, 2)}
        </pre>
      </section>
    </div>
  );
}