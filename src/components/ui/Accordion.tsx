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
        "overflow-hidden rounded-[var(--radius-md)] border border-ink-200 bg-surface shadow-sm",
        className,
      )}
    >
      {items.map((item) => (
        <details
          key={item.question}
          className="group border-b border-ink-100 px-5 py-4 transition-ui last:border-b-0 open:border-blue-100 open:bg-blue-50/40"
        >
          <summary className="cursor-pointer list-none font-semibold text-ink-950 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-4 text-body">
              {item.question}
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ink-200 bg-ink-50 text-primary transition-transform duration-[var(--dur-fast)] group-open:rotate-45"
                aria-hidden
              >
                +
              </span>
            </span>
          </summary>
          <p className="mt-3 pb-1 text-body leading-relaxed text-ink-600">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}