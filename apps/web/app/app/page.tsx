import type { Metadata } from "next";
import { AppShell } from "@/components/app/app-shell";
import { EngineTable } from "@/components/app/engine-table";
import { getDemoWorkspace } from "@/lib/demo";

export const metadata: Metadata = {
  title: "Overview · Demo | Upnamed",
  robots: { index: false, follow: false },
};

const ENGINE_LABEL: Record<string, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  claude: "Claude",
  google_ai_overview: "AI Overviews",
  google_ai_mode: "AI Mode",
};

const pct = (n: number) => `${Math.round(n * 100)}%`;

export default async function OverviewPage() {
  const ws = await getDemoWorkspace();
  const m = ws.metrics;
  const totalMentions = ws.shareOfVoice.reduce((a, s) => a + s.mentions, 0) || 1;
  const kpis = [
    {
      label: "Visibility score",
      value: String(Math.round(m.visibilityScore)),
      note: "0–100, position-weighted",
    },
    { label: "Mention rate", value: pct(m.mentionRate), note: `${m.runs} answers` },
    {
      label: "Avg. position when named",
      value: m.avgPosition === null ? "—" : String(m.avgPosition),
      note: "1 = named first",
    },
    {
      label: "Share of voice",
      value: m.shareOfVoice === null ? "—" : pct(m.shareOfVoice),
      note: "vs tracked competitors",
    },
  ];

  return (
    <AppShell active="overview" workspaceName={ws.name} fixCount={ws.fixes.length}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="m-0 font-mono text-xs tracking-[0.06em] text-muted uppercase">
            {ws.vertical} · {ws.place} · {ws.questions.length} questions · {ws.engines.length}{" "}
            engines
          </p>
          <h1 className="m-0 font-display text-[40px] font-extrabold tracking-[-0.03em]">
            Overview
          </h1>
        </div>
        <button
          type="button"
          disabled
          title="Available once accounts open"
          className="cursor-not-allowed rounded-[10px] border-0 bg-action px-[18px] py-3 text-[15px] font-semibold text-white opacity-60"
        >
          Run scan now
        </button>
      </div>

      <section
        aria-label="Key numbers"
        className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-3"
      >
        {kpis.map((k) => (
          <div
            key={k.label}
            className="flex flex-col gap-2 rounded-2xl border border-line bg-white px-5 py-[18px]"
          >
            <span className="text-sm text-muted">{k.label}</span>
            <span className="font-display text-[40px] leading-none font-extrabold tracking-[-0.02em]">
              {k.value}
            </span>
            <span className="font-mono text-[13px] text-muted">{k.note}</span>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] gap-4">
        <div className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-[22px]">
          <h2 className="m-0 text-lg font-semibold">By engine</h2>
          {ws.engines.map((e) => {
            const b = m.byEngine[e];
            return (
              <div key={e} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-3 text-[15px]">
                  <span>{ENGINE_LABEL[e]}</span>
                  <span className="font-mono">
                    {pct(b?.mentionRate ?? 0)} · score {Math.round(b?.visibilityScore ?? 0)}
                  </span>
                </div>
                <div className="h-2 rounded bg-line-2">
                  <div
                    className="h-2 rounded bg-action"
                    style={{ width: `${Math.max(2, (b?.mentionRate ?? 0) * 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-[22px]">
          <h2 className="m-0 text-lg font-semibold">Share of voice</h2>
          {ws.shareOfVoice.map((v) => {
            const share = v.mentions / totalMentions;
            return (
              <div key={v.name} className="flex flex-col gap-1.5">
                <div
                  className={`flex justify-between gap-3 text-[15px] ${v.you ? "font-semibold" : ""}`}
                >
                  <span>
                    {v.name}
                    {v.you ? " (you)" : ""}
                  </span>
                  <span className="font-mono">{pct(share)}</span>
                </div>
                <div className="h-2 rounded bg-line-2">
                  <div
                    className={`h-2 rounded ${v.you ? "bg-action" : "bg-ink"}`}
                    style={{ width: `${Math.max(2, share * 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <EngineTable rows={ws.questions} engines={ws.engines} />

      <section
        aria-label="Top cited sources"
        className="flex flex-col gap-3 rounded-2xl bg-ink p-[22px] text-white"
      >
        <h2 className="m-0 text-lg font-semibold">Sites the AI read most</h2>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-2 p-0">
          {m.topSources.slice(0, 6).map((s) => (
            <li
              key={s.domain}
              className="flex justify-between gap-3 border-t border-[#262D38] py-3 text-[15px]"
            >
              <span>{s.domain}</span>
              <span className="font-mono text-[#9AA2AF]">{s.runs} answers</span>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
