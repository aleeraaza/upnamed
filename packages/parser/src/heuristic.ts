import {
  type AnswerInput,
  type AnswerParser,
  normalizeParsed,
  PARSER_VERSION,
  type ParsedAnswer,
  type ParsedBusiness,
  type ParseResult,
} from "./schema.js";

const LIST_ITEM = /^\s*(?:\d+[.)]|[-*•])\s+(.*)$/;
const BOLD = /\*\*([^*]{2,80})\*\*/g;
const HEADING = /^#{1,6}\s+(.*)$/;
/** Words that start bolded labels, not business names ("**Why:**", "**Note**"). */
const LABEL_WORDS = new Set([
  "why",
  "note",
  "tip",
  "tips",
  "pros",
  "cons",
  "cost",
  "price",
  "summary",
  "bottom line",
  "location",
  "phone",
  "website",
  "rating",
  "reviews",
  "best for",
]);

function cleanName(raw: string): string {
  return raw
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/\s*[-–—:|(].*$/, "")
    .replace(/[.,;]+$/, "")
    .trim();
}

function looksLikeName(name: string): boolean {
  if (name.length < 3 || name.length > 80) return false;
  if (LABEL_WORDS.has(name.toLowerCase())) return false;
  if (!/[A-Z]/.test(name)) return false;
  return name.split(/\s+/).length <= 8;
}

function sentimentOf(line: string): ParsedBusiness["sentiment"] {
  return /\b(avoid|complain\w*|poor|negative|scam|warning|beware|overcharg\w*)\b/i.test(line)
    ? "negative"
    : "positive";
}

/**
 * Offline extraction used in fake mode, tests, and as a fallback when the LLM parser fails.
 * Reads bolded names first, then list items / headings that start with a capitalised name.
 * It is deliberately conservative: precision over recall.
 */
export function heuristicExtract(text: string): ParsedAnswer {
  const found: ParsedBusiness[] = [];
  const add = (rawName: string, line: string) => {
    const name = cleanName(rawName);
    if (!looksLikeName(name)) return;
    const reason = line
      .split(/[:—–]\s+/)
      .slice(1)
      .join(" ")
      .trim();
    found.push({
      name,
      position: found.length + 1,
      sentiment: sentimentOf(line),
      reason: reason === "" ? null : reason.slice(0, 300),
      url: null,
    });
  };

  for (const line of text.split(/\r?\n/)) {
    const bolds = [...line.matchAll(BOLD)].map((m) => m[1] ?? "");
    const listItem = LIST_ITEM.exec(line)?.[1];
    const heading = HEADING.exec(line)?.[1];
    if (bolds.length > 0 && (listItem !== undefined || heading !== undefined)) {
      add(bolds[0] ?? "", line);
    } else if (heading !== undefined) {
      add(heading.replace(/^\d+[.)]\s*/, ""), line);
    } else if (
      listItem !== undefined &&
      /^[A-Z][\w&'.]+(?:\s+[A-Z&][\w&'.]*){0,6}\s*[-–—:]/.test(listItem)
    ) {
      add(listItem, line);
    } else {
      for (const b of bolds) add(b, line);
    }
  }
  const parsed = normalizeParsed({ businesses: found, isRecommendationList: found.length > 0 });
  return parsed;
}

export class HeuristicParser implements AnswerParser {
  async parse(input: AnswerInput): Promise<ParseResult> {
    return {
      parsed: heuristicExtract(input.text),
      parserVersion: `${PARSER_VERSION}+heuristic`,
      method: "heuristic",
      costUsd: 0,
    };
  }
}
