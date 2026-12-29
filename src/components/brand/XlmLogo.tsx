import { cn } from "@/lib/cn";

/** Simplified xLM mark inspired by continuousintelligence.ai (infinity ring + wordmark). */
export function XlmLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
        className="shrink-0"
      >
        <circle cx="18" cy="18" r="16" stroke="#06c286" strokeWidth="2.5" />
        <path
          d="M11 18c0-3.5 2.5-6 7-6s7 2.5 7 6-2.5 6-7 6-7-2.5-7-6Z"
          stroke="#003296"
          strokeWidth="2.5"
        />
        <path d="M14 18h8" stroke="#003296" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="font-heading text-xl font-extrabold tracking-tight text-primary sm:text-2xl">
        xLM
      </span>
    </span>
  );
}