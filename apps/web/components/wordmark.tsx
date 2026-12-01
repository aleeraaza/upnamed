import { cn } from "@/lib/utils";

/** Upnamed logo: a rounded tile with a rising line, plus the wordmark. Colours follow the theme. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-2 text-lg font-bold tracking-tight", className)}
    >
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0">
        <rect width="22" height="22" rx="6" className="fill-foreground" />
        <path
          d="M6 13.5 9.5 9l3 3L16 7"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-background"
        />
      </svg>
      upnamed
    </span>
  );
}
