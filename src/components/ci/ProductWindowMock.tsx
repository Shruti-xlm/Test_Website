import { Badge } from "@/components/ui/Badge";

/** Lightweight product UI chrome (CI home hero window style). */
export function ProductWindowMock() {
  return (
    <div className="mt-10 w-full max-w-5xl overflow-hidden rounded-[var(--radius-lg)] border border-ink-200 bg-surface shadow-[0_1px_2px_rgb(15_23_43/0.04),0_40px_80px_-40px_rgb(15_23_43/0.28)]">
      <div className="flex items-center gap-2 border-b border-ink-100 bg-ink-50/80 px-4 py-3">
        <span className="size-2.5 rounded-full bg-ink-300" />
        <span className="size-2.5 rounded-full bg-ink-300" />
        <span className="size-2.5 rounded-full bg-ink-300" />
        <span className="ml-3 rounded-md border border-ink-200 bg-surface px-3 py-1 font-mono text-xs text-ink-500">
          app.continuousintelligence.ai/civ
        </span>
      </div>
      <div className="grid gap-0 lg:grid-cols-[11rem_1fr]">
        <aside className="hidden border-r border-ink-100 bg-ink-50/50 p-4 lg:block">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-400">
            Workspace
          </p>
          <ul className="mt-3 space-y-2 text-sm font-medium text-ink-700">
            <li className="rounded-lg bg-blue-50 px-2 py-1.5 text-primary">Protocols</li>
            <li className="px-2 py-1.5">Trace matrix</li>
            <li className="px-2 py-1.5">Evidence</li>
          </ul>
        </aside>
        <div className="p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400">
                Validation record
              </p>
              <p className="font-heading text-lg font-bold text-ink-950">URS · Release 4.2</p>
            </div>
            <Badge tone="success">Signed</Badge>
          </div>
          <div className="mt-4 overflow-hidden rounded-[var(--radius-sm)] border border-ink-100">
            <table className="w-full text-left text-sm">
              <thead className="bg-ink-50 text-xs font-semibold uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Req ID</th>
                  <th className="px-3 py-2 font-semibold">Test</th>
                  <th className="hidden px-3 py-2 font-semibold sm:table-cell">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                <tr>
                  <td className="px-3 py-2 font-mono text-xs text-ink-600">URS-014</td>
                  <td className="px-3 py-2 text-ink-800">Audit trail capture</td>
                  <td className="hidden px-3 py-2 sm:table-cell">
                    <Badge tone="info">In review</Badge>
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-mono text-xs text-ink-600">URS-019</td>
                  <td className="px-3 py-2 text-ink-800">Electronic signatures</td>
                  <td className="hidden px-3 py-2 sm:table-cell">
                    <Badge tone="success">Pass</Badge>
                  </td>
                </tr>
                <tr className="bg-amber-50/60">
                  <td className="px-3 py-2 font-mono text-xs text-ink-600">URS-022</td>
                  <td className="px-3 py-2 text-ink-800">Temp excursion alert</td>
                  <td className="hidden px-3 py-2 sm:table-cell">
                    <Badge tone="warning">Flagged</Badge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 font-mono text-[11px] text-ink-400">
            AUDIT · 2026-03-14T09:41Z · reviewer@your-firm.com
          </p>
        </div>
      </div>
    </div>
  );
}