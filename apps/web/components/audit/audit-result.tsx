import type { EngineId } from "@upnamed/core";
import type { AuditInput, AuditResult } from "@upnamed/jobs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card size="sm" className="gap-1 px-4">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span className="text-3xl font-bold tracking-tight">{value}</span>
    </Card>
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
  const totalFixes = result.fixes.length + hiddenFixCount;

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-6 pt-12 pb-24">
      <section aria-label="Result" className="flex flex-col gap-3">
        <p className="m-0 text-[13px] text-muted-foreground">
          Free audit · {input.businessName}
          {place ? ` · ${place}` : ""} · {date}
        </p>
        <h1 className="m-0 text-4xl leading-none font-bold tracking-[-0.045em] text-balance md:text-[52px]">
          AI named you in{" "}
          <span className="text-primary">
            {named} of {m.runs}
          </span>{" "}
          answers.
        </h1>
        <p className="m-0 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">
          We asked {result.questions.length} questions your {VERTICAL_NOUN[input.vertical]} ask,{" "}
          {result.attempts} times each, on {result.engines.map((e) => ENGINE_NAME[e]).join(" and ")}
          .{top ? ` ${top.name} was named most often, in ${top.runs} answers.` : ""}
        </p>
      </section>

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Mention rate" value={`${Math.round(m.mentionRate * 100)}%`} />
        <Stat
          label="Avg. position"
          value={m.avgPosition === null ? "—" : `#${Math.round(m.avgPosition * 10) / 10}`}
        />
        <Stat label="Visibility score" value={String(Math.round(m.visibilityScore))} />
        <Stat label="Fixes found" value={String(totalFixes)} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Who AI named instead</CardTitle>
            <CardDescription>Answers out of {m.runs}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {result.namedInstead.length === 0 ? (
              <p className="m-0 text-muted-foreground">
                No other business was named often. That’s an open field.
              </p>
            ) : (
              bars.map((b) => (
                <div key={b.name} className="flex flex-col gap-1.5">
                  <div
                    className={`flex justify-between gap-3 text-sm ${b.you ? "font-semibold" : ""}`}
                  >
                    <span>{b.name}</span>
                    <span>{b.runs}</span>
                  </div>
                  <Progress
                    value={(100 * b.runs) / Math.max(1, m.runs)}
                    aria-label={`${b.name}: ${b.runs} answers`}
                    className={`h-2 ${b.you ? "" : "[&>*]:bg-chart-2"}`}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="pb-0">
          <CardHeader>
            <CardTitle className="font-semibold">Question by question</CardTitle>
            <CardDescription>Times you were named, per engine</CardDescription>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Question</TableHead>
                {result.engines.map((e) => (
                  <TableHead key={e}>{ENGINE_NAME[e]}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.questions.map((q) => (
                <TableRow key={q.text}>
                  <TableCell className="py-3 pl-4 whitespace-normal">{q.text}</TableCell>
                  {result.engines.map((e) => {
                    const cell = q.perEngine[e];
                    const zero = !cell || cell.named === 0;
                    return (
                      <TableCell key={e}>
                        <Badge
                          className={
                            zero
                              ? "bg-warning text-warning-foreground"
                              : "bg-success text-success-foreground"
                          }
                        >
                          {cell ? `${cell.named}/${cell.runs}` : "—"}
                          <span className="sr-only">{zero ? " not named" : " named"}</span>
                        </Badge>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>

      {result.sources.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Sites the AI read</CardTitle>
            <CardDescription>
              Cited in the answers. “Without you” counts answers that named someone else.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {result.sources.slice(0, 6).map((s) => (
              <div
                key={s.domain}
                className="flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm"
              >
                <span>{s.domain}</span>
                <span className="text-muted-foreground">
                  {s.runs} · {s.runsWithoutYou} without you
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <section className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Your top fixes</CardTitle>
            <CardDescription>Ranked by impact against effort</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {totalFixes === 0 ? (
              <p className="m-0 text-muted-foreground">
                No clear fixes from this small sample. A full scan asks 40 questions on 6 engines
                and usually finds several.
              </p>
            ) : (
              <>
                {result.fixes.map((f) => (
                  <FixRow key={f.key} fix={f} />
                ))}
                {hiddenFixCount > 0 ? (
                  <div className="rounded-lg border border-dashed px-3.5 py-3 text-sm text-muted-foreground">
                    {hiddenFixCount} more {hiddenFixCount === 1 ? "fix" : "fixes"} in the full
                    report
                  </div>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
        <UnlockForm shareId={shareId} totalFixes={totalFixes} startIndex={result.fixes.length} />
      </section>

      <p className="m-0 text-[13px] text-muted-foreground">
        Answers came from official APIs with web search on{place ? `, asked from ${place}` : ""}. AI
        answers vary between runs; this is a small sample. Upnamed is not affiliated with any AI
        provider.
      </p>
    </main>
  );
}
