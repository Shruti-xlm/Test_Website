import { cn } from "@/lib/cn";

export function Accordion({
  items,
  className,
}: {
  items: { question: string; answer: string }[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "divide-y divide-ink-100 overflow-hidden rounded-sm border border-ink-200 bg-surface",
        className,
      )}
    >
      {items.map((item) => (
        <details key={item.question} className="group px-5 py-4">
          <summary className="cursor-pointer list-none font-bold text-ink-950 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-4 text-body">
              {item.question}
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-xs border border-ink-200 bg-ink-50 text-primary transition-transform duration-[var(--dur-fast)] group-open:rotate-45"
                aria-hidden
              >
                +
              </span>
            </span>
          </summary>
          <p className="mt-3 pb-1 text-body leading-relaxed text-ink-600">
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  );
}