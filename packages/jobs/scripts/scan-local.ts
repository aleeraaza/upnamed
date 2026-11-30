/**
 * Run a scan from the terminal. Free by default (fake engines + heuristic parser).
 *
 *   pnpm scan:local --vertical law --service immigration --service H-1B --city Houston --region Texas \
 *     --self "Sandoval Law" --competitor "Alvarez & Reyes Immigration" --questions 5 --attempts 2
 *
 *   pnpm scan:local --question "best immigration lawyer in Houston" --engines chatgpt,perplexity --mode live
 *
 * Live mode reads API keys and model names from the repo's .env (see .env.example) and stops
 * starting new calls once --budget (USD, default 0.50) is spent.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createEngines, type EnginesMode, parseEngineList } from "@upnamed/engines";
import { type AnswerParser, ClaudeParser, HeuristicParser } from "@upnamed/parser";
import { getVertical, starterQuestions } from "@upnamed/verticals";
import { MemoryAnswerCache } from "../src/cache.js";
import { runScan } from "../src/scan.js";

const envFile = fileURLToPath(new URL("../../../.env", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const { values } = parseArgs({
  // pnpm forwards a literal "--" separator; drop it.
  args: process.argv.slice(2).filter((a) => a !== "--"),
  options: {
    mode: { type: "string", default: "fake" },
    engines: { type: "string", default: "chatgpt,gemini,perplexity,claude" },
    vertical: { type: "string", default: "law" },
    question: { type: "string", multiple: true },
    service: { type: "string", multiple: true },
    city: { type: "string", default: "Houston" },
    region: { type: "string", default: "Texas" },
    country: { type: "string", default: "US" },
    language: { type: "string", default: "en" },
    self: { type: "string", default: "Sandoval Law" },
    website: { type: "string" },
    competitor: { type: "string", multiple: true },
    questions: { type: "string", default: "5" },
    attempts: { type: "string", default: "2" },
    budget: { type: "string", default: "0.50" },
    parser: { type: "string" },
  },
});

const mode: EnginesMode = values.mode === "live" ? "live" : "fake";
const engineIds = parseEngineList(values.engines);
const engines = createEngines(engineIds, mode, process.env);

function makeParser(): AnswerParser {
  const wantLlm = (values.parser ?? (mode === "live" ? "llm" : "heuristic")) === "llm";
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.PARSER_MODEL;
  if (!wantLlm) return new HeuristicParser();
  if (!apiKey || !model) {
    console.warn("PARSER_MODEL or ANTHROPIC_API_KEY not set: using the heuristic parser.");
    return new HeuristicParser();
  }
  return new ClaudeParser({
    apiKey,
    model,
    priceInPerMTok: Number(process.env.PARSER_PRICE_IN ?? 4),
    priceOutPerMTok: Number(process.env.PARSER_PRICE_OUT ?? 20),
  });
}

const pack = getVertical(values.vertical ?? "law");
const questionTexts =
  values.question && values.question.length > 0
    ? values.question
    : starterQuestions(
        pack,
        {
          service: values.service && values.service.length > 0 ? values.service : ["immigration"],
          city: [values.city ?? ""],
          neighborhood: [],
          language: [],
        },
        Number(values.questions),
      ).map((q) => q.text);

const competitors = (
  values.competitor ?? ["Alvarez & Reyes Immigration", "Harbor Point Law Group"]
).map((name, i) => ({ id: String.fromCharCode(97 + i), name }));

console.log(
  `\nUpnamed scan · ${mode} · ${engineIds.join(", ")} · ${questionTexts.length} questions × ${values.attempts} attempts · budget $${values.budget}\n`,
);

const started = Date.now();
const out = await runScan({
  questions: questionTexts.map((text, i) => ({ id: `q${i + 1}`, text })),
  engines,
  parser: makeParser(),
  locale: {
    country: values.country ?? "US",
    region: values.region,
    city: values.city,
    language: values.language ?? "en",
  },
  self: { name: values.self ?? "", website: values.website ?? null },
  competitors,
  attempts: Number(values.attempts),
  budgetUsd: Number(values.budget),
  cache: new MemoryAnswerCache(),
  onProgress: (done, total) => {
    if (process.stdout.isTTY || done === total) process.stdout.write(`\r  ${done}/${total} runs`);
  },
});
console.log(`  done in ${((Date.now() - started) / 1000).toFixed(1)}s\n`);

const entityName = (e: string | null) =>
  e === null
    ? "-"
    : e === "self"
      ? values.self
      : (competitors.find((c) => `competitor:${c.id}` === e)?.name ?? e);

const pct = (n: number) => `${Math.round(n * 100)}%`;
const m = out.metrics;
console.log("Headline");
console.table({
  "Visibility score": m.visibilityScore,
  "Mention rate": pct(m.mentionRate),
  "Share of voice": m.shareOfVoice === null ? "-" : pct(m.shareOfVoice),
  "Avg position when named": m.avgPosition ?? "-",
  "Runs (failed / skipped)": `${m.runs} (${out.failed} / ${out.skipped})`,
  "Cost (USD)": out.costUsd.toFixed(4),
});

console.log("By engine");
console.table(
  Object.fromEntries(
    Object.entries(m.byEngine).map(([e, b]) => [
      e,
      { runs: b?.runs, mention: pct(b?.mentionRate ?? 0), score: b?.visibilityScore },
    ]),
  ),
);

console.log("By question");
console.table(
  questionTexts.map((text, i) => {
    const b = m.byQuestion[`q${i + 1}`];
    return {
      question: text,
      named: `${b?.namedRuns ?? 0}/${b?.runs ?? 0}`,
      "named instead": entityName(b?.topOtherEntity ?? null),
    };
  }),
);

if (m.topSources.length > 0) {
  console.log("Top cited sources");
  console.table(m.topSources.slice(0, 8));
}

const unknown = new Map<string, number>();
for (const r of out.runs) for (const n of r.unknownNames) unknown.set(n, (unknown.get(n) ?? 0) + 1);
if (unknown.size > 0) {
  console.log("Other businesses named (possible competitors to track)");
  console.table(
    [...unknown]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count })),
  );
}
const failures = out.runs.filter((r) => r.status === "failed");
if (failures.length > 0) {
  console.log("Failures");
  for (const f of failures.slice(0, 5))
    console.log(`  ${f.engine} ${f.questionId}#${f.attempt}: ${f.error}`);
}
