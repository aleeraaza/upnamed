import type { Metadata } from "next";
import { AppShell } from "@/components/app/app-shell";
import { getDemoWorkspace } from "@/lib/demo";

export const metadata: Metadata = {
  title: "Fixes · Demo | Upnamed",
  robots: { index: false, follow: false },
};

const IMPACT = { 3: "HIGH", 2: "MED", 1: "LOW" } as const;
const OWNER = { you: "you", developer: "developer", upnamed: "Upnamed" } as const;
const KIND = {
  listing: "Listings",
  website: "Website",
  content: "Content",
  reviews: "Reviews",
} as const;

export default async function FixesPage() {
  const ws = await getDemoWorkspace();
  const [first, ...rest] = ws.fixes;

  return (
    <AppShell active="fixes" workspaceName={ws.name} fixCount={ws.fixes.length}>
      <div className="flex flex-col gap-1.5">
        <p className="m-0 font-mono text-xs tracking-[0.06em] text-muted">
          {ws.fixes.length} OPEN · RANKED BY IMPACT ÷ EFFORT
        </p>
        <h1 className="m-0 font-display text-[40px] font-extrabold tracking-[-0.03em]">Fixes</h1>
      </div>

      {first ? (
        <div className="flex flex-wrap items-start gap-4">
          <ul className="m-0 min-w-0 flex-[1_1_360px] list-none overflow-hidden rounded-2xl border border-line bg-white p-0">
            {ws.fixes.map((f, i) => (
              <li
                key={f.key}
                className={`flex flex-col gap-1.5 px-5 py-[18px] ${i === 0 ? "bg-[#E8EBFF]" : ""} ${
                  i < ws.fixes.length - 1 ? "border-b border-line-2" : ""
                }`}
              >
                <div className="flex justify-between gap-2.5">
                  <strong className="text-[15px]">{f.title}</strong>
                  <span
                    className={`h-fit rounded-[5px] px-[7px] py-[3px] font-mono text-[11px] ${
                      f.impact === 3
                        ? "bg-ink text-marker"
                        : f.impact === 2
                          ? "bg-line"
                          : "bg-line-2"
                    }`}
                  >
                    {IMPACT[f.impact]}
                  </span>
                </div>
                <span className="text-[13px] text-muted">
                  {KIND[f.kind]} · ~{f.effortMinutes} min · {OWNER[f.owner]}
                </span>
              </li>
            ))}
          </ul>

          <article
            aria-label="Fix detail"
            className="flex min-w-0 flex-[2_1_480px] flex-col gap-[22px] rounded-2xl border border-line bg-white p-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-2">
                <p className="m-0 font-mono text-xs text-muted uppercase">
                  {KIND[first.kind]} · est. {first.effortMinutes} min · {IMPACT[first.impact]}{" "}
                  impact
                </p>
                <h2 className="m-0 font-display text-[32px] leading-[1.1] font-extrabold tracking-[-0.02em]">
                  {first.title}
                </h2>
              </div>
              <button
                type="button"
                disabled
                title="Available once accounts open"
                className="cursor-not-allowed rounded-[10px] border-0 bg-action px-4 py-[11px] text-[15px] font-semibold text-white opacity-60"
              >
                Mark as done
              </button>
            </div>
            <section aria-label="Steps" className="flex flex-col gap-3">
              <h3 className="m-0 text-[17px] font-semibold">Steps</h3>
              <ol className="m-0 flex flex-col gap-2.5 pl-[22px] text-[15px] leading-[1.55] text-[#1E242D]">
                {first.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </section>
            {rest.length > 0 ? (
              <p className="m-0 text-sm text-muted">
                Showing the top-ranked fix. Opening any fix, and drafts (pages, profile bios,
                markup), arrive with accounts.
              </p>
            ) : null}
          </article>
        </div>
      ) : (
        <p className="rounded-2xl border border-line bg-white p-6">No open fixes.</p>
      )}
    </AppShell>
  );
}
