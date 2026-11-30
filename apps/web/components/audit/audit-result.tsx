import type { EngineId, Fix } from "@upnamed/core";
import type { AuditInput, AuditResult } from "@upnamed/jobs";
import { CopyLinkButton } from "./copy-link-button";
import { FixRow } from "./fix-row";
import { UnlockForm } from "./unlock-form";

const ENGINE_NAME: Record<EngineId, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  claude: "Claude",
  google_ai_overview: "AI Overviews",
  google_ai_mode: "AI Mode",
};

const VERTICAL_NOUN: Record<AuditInput["vertical"], string> = {
  law: "clients",
  shopify: "shoppers",
  home_services: "customers",
};

interface Props {
  shareId: string;
  input: AuditInput;
  createdAt: string;
  result: AuditResult;
  hiddenFixCount: number;
  unlocked: boolean;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-[18px]">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="font-display text-4xl font-extrabold">{value}</span>
    </div>
  );
}

export function AuditResultView({ shareId, input, createdAt, result, hiddenFixCount }: Props) {
  const m = result.metrics;
  const named = Math.round(m.mentionRate * m.runs);
  const top = result.namedInstead[0];
  const place = [input.city, input.region].filter(Boolean).join(", ");
  const date = new Date(createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const bars = [
    ...result.namedInstead.slice(0, 4).map((n) => ({ name: n.name, runs: n.runs, you: false })),
    { name: `${input.businessName} (you)`, runs: named, you: true },
  ];
  const maxRuns = Math.max(1, m.runs);
  const totalFixes = result.fixes.length + hiddenFixCount;

  return (
    <main className="mx-auto flex max-w-[1240px] flex-col gap-10 px-8 pt-14 pb-24">
      <section
        aria-label="Result"
        className="grid grid-cols-[repeat(auto-fit,minmax(min(460px,100%),1fr))] items-end gap-10 border-b-2 border-ink pb-10"
      >
        <div className="flex flex-col gap-4">
          <p className="m-0 font-mono text-[13px] tracking-[0.06em] text-muted uppercase">
            Free audit · {input.businessName}
            {place ? ` · ${place}` : ""} · {date}
          </p>
          <h1 className="m-0 font-display text-[clamp(40px,5vw,68px)] leading-none font-extrabold tracking-[-0.035em] text-balance">
            AI named you in{" "}
            <span className="marker">
              {named} of {m.runs}
            </span>{" "}
            answers.
          </h1>
          <p className="m-0 max-w-[600px] text-lg leading-[1.55] text-text-2">
            We asked {result.questions.length} questions your {VERTICAL_NOUN[input.vertical]} ask,{" "}
            {result.attempts} times each, on{" "}
            {result.engines.map((e) => ENGINE_NAME[e]).join(" and ")}.
            {top ? ` The business named most often was ${top.name}, in ${top.runs} answers.` : ""}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Mention rate" value={`${Math.round(m.mentionRate * 100)}%`} />
          <Stat
            label="Avg. position"
            value={m.avgPosition === null ? "—" : `#${Math.round(m.avgPosition * 10) / 10}`}
          />
          <Stat label="Fixes found" value={String(totalFixes)} />
        </div>
      </section>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-6">
        <div className="flex flex-col gap-5 rounded-[20px] border border-line bg-white p-7">
          <h2 className="m-0 font-display text-[26px] font-bold tracking-[-0.02em]">
            Who the AI named instead
          </h2>
          {result.namedInstead.length === 0 ? (
            <p className="m-0 text-base text-text-2">
              No other business was named often. That’s an open field.
            </p>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-4 p-0">
              {bars.map((b) => (
                <li key={b.name} className="flex flex-col gap-1.5">
                  <div
                    className={`flex justify-between gap-3 text-[15px] ${b.you ? "font-semibold" : ""}`}
                  >
                    <span>{b.name}</span>
                    <span className="font-mono">{b.runs}</span>
                  </div>
                  <div className="h-2.5 rounded-[5px] bg-line-2">
                    <div
                      className={`h-2.5 rounded-[5px] ${b.you ? "bg-action" : "bg-ink"}`}
                      style={{ width: `${Math.max(2, (100 * b.runs) / maxRuns)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="flex flex-col gap-4 rounded-[20px] border border-line bg-white p-7">
          <h2 className="m-0 font-display text-[26px] font-bold tracking-[-0.02em]">
            Question by question
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] border-collapse text-[15px]">
              <thead>
                <tr className="text-left font-mono text-xs text-muted">
                  <th scope="col" className="py-2.5 pr-2 font-medium">
                    QUESTION
                  </th>
                  {result.engines.map((e) => (
                    <th key={e} scope="col" className="px-2 py-2.5 font-medium uppercase">
                      {ENGINE_NAME[e]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.questions.map((q) => (
                  <tr key={q.text} className="border-t border-line-2">
                    <td className="py-3.5 pr-2">{q.text}</td>
                    {result.engines.map((e) => {
                      const cell = q.perEngine[e];
                      const zero = !cell || cell.named === 0;
                      return (
                        <td
                          key={e}
                          className={`px-2 py-3.5 font-mono ${zero ? "text-down-ink" : ""}`}
                        >
                          {cell ? `${cell.named}/${cell.runs}` : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="m-0 text-[13px] text-muted">
            Red numbers mean you weren’t named in any answer to that question on that engine.
          </p>
        </div>
      </section>

      {result.sources.length > 0 ? (
        <section className="flex flex-col gap-4 rounded-[20px] border border-line bg-white p-7">
          <h2 className="m-0 font-display text-[26px] font-bold tracking-[-0.02em]">
            Sites the AI read
          </h2>
          <p className="m-0 text-[15px] text-text-2">
            Websites cited in the answers. The second number counts answers that named someone else.
          </p>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-2 p-0">
            {result.sources.slice(0, 6).map((s) => (
              <li
                key={s.domain}
                className="flex justify-between gap-3 rounded-[10px] border border-line-2 px-3.5 py-3 text-sm"
              >
                <span>{s.domain}</span>
                <span className="font-mono text-muted">
                  {s.runs} · {s.runsWithoutYou} without you
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid grid-cols-[repeat(auto-fit,minmax(min(460px,100%),1fr))] items-start gap-6">
        <div className="flex flex-col gap-3.5">
          <h2 className="m-0 font-display text-[30px] font-extrabold tracking-[-0.02em]">
            Your top fixes
          </h2>
          {totalFixes === 0 ? (
            <p className="m-0 rounded-[20px] border border-line bg-white p-6 text-base text-text-2">
              No clear fixes from this small sample. A full scan asks 40 questions on 6 engines and
              usually finds several.
            </p>
          ) : (
            <ul className="m-0 list-none overflow-hidden rounded-[20px] border border-line bg-white p-0">
              {result.fixes.map((f: Fix, i) => (
                <FixRow
                  key={f.key}
                  fix={f}
                  index={i + 1}
                  last={i === result.fixes.length - 1 && hiddenFixCount === 0}
                />
              ))}
              {hiddenFixCount > 0 ? (
                <li className="px-6 py-5 text-sm text-muted">
                  {hiddenFixCount} more {hiddenFixCount === 1 ? "fix" : "fixes"} in the full report.
                </li>
              ) : null}
            </ul>
          )}
          <CopyLinkButton path={`/audit/${shareId}`} />
        </div>

        <UnlockForm shareId={shareId} totalFixes={totalFixes} startIndex={result.fixes.length} />
      </section>

      <p className="m-0 text-[13px] text-muted">
        Answers came from official APIs with web search on{place ? `, asked from ${place}` : ""}. AI
        answers vary between runs; this is a small sample. Upnamed is not affiliated with any AI
        provider.
      </p>
    </main>
  );
}
