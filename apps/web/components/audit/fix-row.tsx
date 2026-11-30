import type { Fix } from "@upnamed/core";

const IMPACT: Record<Fix["impact"], string> = { 3: "HIGH", 2: "MED", 1: "LOW" };

/** One fix in a list. Shared by the audit result and the unlocked list. */
export function FixRow({ fix, index, last }: { fix: Fix; index: number; last: boolean }) {
  const high = fix.impact === 3;
  return (
    <li className={`flex gap-4 px-6 py-5 ${last ? "" : "border-b border-line-2"}`}>
      <span
        className={`h-fit rounded-md px-2 py-1 font-mono text-xs ${high ? "bg-ink text-marker" : "bg-line text-ink"}`}
        title={`Impact: ${IMPACT[fix.impact]}`}
      >
        {index}
      </span>
      <div className="flex flex-col gap-1">
        <strong className="text-base">
          {fix.title} <span className="sr-only">({IMPACT[fix.impact]} impact)</span>
        </strong>
        <span className="text-sm text-muted">{fix.steps[0]}</span>
        <span className="font-mono text-xs text-muted">
          {IMPACT[fix.impact]} IMPACT · ~{fix.effortMinutes} MIN ·{" "}
          {fix.owner === "you" ? "YOU" : fix.owner.toUpperCase()}
        </span>
      </div>
    </li>
  );
}
