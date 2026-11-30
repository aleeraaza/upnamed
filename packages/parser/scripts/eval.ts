/**
 * Parser eval. Usage:
 *   pnpm --filter @upnamed/parser eval              # heuristic parser, free
 *   PARSER_MODE=llm pnpm --filter @upnamed/parser eval   # Claude parser, needs ANTHROPIC_API_KEY + PARSER_MODEL
 * Exits 1 when F1 is below EVAL_MIN_F1 (default 0.95).
 */
import { readFileSync } from "node:fs";
import { ClaudeParser } from "../src/claude-parser.js";
import { type EvalCase, scoreExtraction } from "../src/evaluate.js";
import { HeuristicParser } from "../src/heuristic.js";
import type { AnswerParser } from "../src/schema.js";

const cases = JSON.parse(
  readFileSync(new URL("../eval/cases.json", import.meta.url), "utf8"),
) as EvalCase[];

function makeParser(): AnswerParser {
  if (process.env.PARSER_MODE !== "llm") return new HeuristicParser();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.PARSER_MODEL;
  if (!apiKey || !model)
    throw new Error("PARSER_MODE=llm needs ANTHROPIC_API_KEY and PARSER_MODEL");
  return new ClaudeParser({
    apiKey,
    model,
    priceInPerMTok: Number(process.env.PARSER_PRICE_IN ?? 4),
    priceOutPerMTok: Number(process.env.PARSER_PRICE_OUT ?? 20),
  });
}

const parser = makeParser();
const outputs = [];
let cost = 0;
for (const c of cases) {
  const r = await parser.parse({ question: c.question, text: c.answer });
  cost += r.costUsd;
  outputs.push(r.parsed);
  const got = r.parsed.businesses.map((b) => b.name).join(" | ") || "(none)";
  console.log(`${c.id.padEnd(20)} ${r.method.padEnd(9)} ${got}`);
}
const score = scoreExtraction(cases, outputs);
const synthetic = cases.filter((c) => c.source === "synthetic").length;
console.log(
  "\n",
  score,
  `\ncases: ${cases.length} (${synthetic} synthetic)  cost: $${cost.toFixed(4)}`,
);
const min = Number(process.env.EVAL_MIN_F1 ?? 0.95);
if (score.f1 < min) {
  console.error(`F1 ${score.f1} is below ${min}`);
  process.exit(1);
}
