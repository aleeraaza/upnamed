"use client";

import type { EngineId } from "@upnamed/core";
import { useState } from "react";

const LABEL: Record<EngineId | "all", string> = {
  all: "All",
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  claude: "Claude",
  google_ai_overview: "AI Overviews",
  google_ai_mode: "AI Mode",
};

export interface EngineTableRow {
  id: string;
  text: string;
  byEngine: Partial<Record<EngineId, { named: number; runs: number }>>;
  namedInstead: string;
}

/** "Questions where you're weakest", filterable by engine (the interactive tabs from the design). */
export function EngineTable({ rows, engines }: { rows: EngineTableRow[]; engines: EngineId[] }) {
  const [engine, setEngine] = useState<EngineId | "all">("all");
  const tabs: (EngineId | "all")[] = ["all", ...engines];

  const score = (r: EngineTableRow) => {
    const cells = engine === "all" ? Object.values(r.byEngine) : [r.byEngine[engine]];
    const named = cells.reduce((a, c) => a + (c?.named ?? 0), 0);
    const runs = cells.reduce((a, c) => a + (c?.runs ?? 0), 0);
    return { named, runs, rate: runs === 0 ? 0 : named / runs };
  };
  const sorted = [...rows].sort((a, b) => score(a).rate - score(b).rate).slice(0, 6);

  return (
    <section
      aria-label="Questions by engine"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-[22px]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-lg font-semibold">Questions where you’re weakest</h2>
        <div
          role="tablist"
          aria-label="Engine"
          className="flex flex-wrap gap-1.5 rounded-xl bg-paper p-1"
        >
          {tabs.map((t) => {
            const selected = t === engine;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setEngine(t)}
                className={`min-h-10 cursor-pointer rounded-[9px] border-0 px-3 py-2 text-sm font-medium ${
                  selected ? "bg-ink text-white" : "bg-transparent text-text-2 hover:text-ink"
                }`}
              >
                {LABEL[t]}
              </button>
            );
          })}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-[15px]">
          <thead>
            <tr className="text-left font-mono text-xs text-muted">
              <th scope="col" className="py-2.5 pr-2 font-medium">
                QUESTION
              </th>
              <th scope="col" className="px-2 py-2.5 font-medium">
                NAMED
              </th>
              <th scope="col" className="py-2.5 pl-2 font-medium">
                NAMED MOST INSTEAD
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const s = score(r);
              return (
                <tr key={r.id} className="border-t border-line-2">
                  <td className="py-3.5 pr-2">{r.text}</td>
                  <td className={`px-2 py-3.5 font-mono ${s.named === 0 ? "text-down-ink" : ""}`}>
                    {s.named}/{s.runs}
                  </td>
                  <td className="py-3.5 pl-2 text-text-2">{r.namedInstead}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
