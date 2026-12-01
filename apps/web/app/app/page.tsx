import type { Metadata } from "next";
import { AppShell } from "@/components/app/app-shell";
import { EngineTable } from "@/components/app/engine-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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

/** Share-of-voice colours, in order: you first, then competitors. All theme chart tokens. */
const SOV_COLORS = ["bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];

const pct = (n: number) => `${Math.round(n * 100)}%`;

export default async function OverviewPage() {
  const ws = await getDemoWorkspace();
  const m = ws.metrics;
  const totalMentions = ws.shareOfVoice.reduce((a, s) => a + s.mentions, 0) || 1;
  let other = 0;
  const sov = ws.shareOfVoice.map((v) => ({
    ...v,
    share: v.mentions / totalMentions,
    color: v.you ? "bg-chart-1" : (SOV_COLORS[other++] ?? "bg-chart-5"),
  }));

  const kpis = [
    {
      label: "Visibility score",
      value: String(Math.round(m.visibilityScore)),
      note: "0–100, position-weighted",
    },
    { label: "Mention rate", value: pct(m.mentionRate), note: `${m.runs} answers` },
    {
      label: "Avg. position",
      value: m.avgPosition === null ? "—" : String(Math.round(m.avgPosition * 10) / 10),
      note: "1 = named first",
    },
    {
      label: "Share of voice",
      value: m.shareOfVoice === null ? "—" : pct(m.shareOfVoice),
      note: "vs tracked competitors",
    },
  ];

  return (
    <AppShell
      active="overview"
      title="Overview"
      workspaceName={ws.name}
      place={ws.place}
      fixCount={ws.fixes.length}
      actions={
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Opens with accounts</span>
          <Button disabled>Run scan</Button>
        </div>
      }
    >
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-2xl font-bold tracking-tight">Overview</h1>
        <p className="m-0 text-sm text-muted-foreground">
          {ws.vertical} · {ws.place} · {ws.questions.length} questions · {ws.engines.length} engines
        </p>
      </div>

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} size="sm" className="gap-1 px-4">
            <span className="text-[13px] text-muted-foreground">{k.label}</span>
            <span className="text-3xl font-bold tracking-tight">{k.value}</span>
            <span className="text-xs text-muted-foreground">{k.note}</span>
          </Card>
        ))}
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">By engine</CardTitle>
            <CardDescription>How often each engine named you</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {ws.engines.map((e) => {
              const b = m.byEngine[e];
              const rate = b?.mentionRate ?? 0;
              return (
                <div key={e} className="grid grid-cols-[110px_1fr_44px] items-center gap-3 text-sm">
                  <span>{ENGINE_LABEL[e]}</span>
                  <Progress
                    value={rate * 100}
                    aria-label={`${ENGINE_LABEL[e]} mention rate`}
                    className="h-2"
                  />
                  <span className="text-right tabular-nums">{pct(rate)}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Share of voice</CardTitle>
            <CardDescription>Mentions across all answers</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex h-3.5 overflow-hidden rounded-full" aria-hidden="true">
              {sov.map((v) => (
                <div key={v.name} className={v.color} style={{ width: `${v.share * 100}%` }} />
              ))}
            </div>
            <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 text-sm sm:grid-cols-2">
              {sov.map((v) => (
                <li
                  key={v.name}
                  className={`flex items-center gap-2 ${v.you ? "font-semibold" : "text-muted-foreground"}`}
                >
                  <span className={`size-2.5 shrink-0 rounded-sm ${v.color}`} aria-hidden="true" />
                  {v.name}
                  {v.you ? " (you)" : ""}
                  <span className="ml-auto tabular-nums">{pct(v.share)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>

      <EngineTable rows={ws.questions} engines={ws.engines} />

      <Card>
        <CardHeader>
          <CardTitle className="font-semibold">Sites the AI read most</CardTitle>
          <CardDescription>Cited across all answers this scan</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {m.topSources.slice(0, 6).map((s) => (
            <div
              key={s.domain}
              className="flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm"
            >
              <span>{s.domain}</span>
              <Badge variant="secondary">{s.runs} answers</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </AppShell>
  );
}
