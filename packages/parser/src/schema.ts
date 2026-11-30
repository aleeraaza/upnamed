import { z } from "zod";

/** Bump when the prompt, schema or heuristic changes. Saved on every parsed answer. */
export const PARSER_VERSION = "2026-12-01.1";

export const ParsedBusinessSchema = z.object({
  name: z.string().describe("Business name exactly as written in the answer"),
  position: z.number().int().describe("1-based order of first appearance among businesses"),
  sentiment: z.enum(["positive", "neutral", "negative"]),
  reason: z.string().nullable().describe("Short reason the answer gives for naming it, or null"),
  url: z
    .string()
    .nullable()
    .describe("Website for this business if the answer links one, else null"),
});

export const ParsedAnswerSchema = z.object({
  businesses: z.array(ParsedBusinessSchema),
  isRecommendationList: z
    .boolean()
    .describe("True when the answer recommends or ranks specific businesses"),
});

export type ParsedBusiness = z.infer<typeof ParsedBusinessSchema>;
export type ParsedAnswer = z.infer<typeof ParsedAnswerSchema>;

export interface AnswerInput {
  question: string;
  text: string;
}

export interface ParseResult {
  parsed: ParsedAnswer;
  parserVersion: string;
  /** "llm" when a model extracted it, "heuristic" for the offline fallback. */
  method: "llm" | "heuristic";
  costUsd: number;
}

export interface AnswerParser {
  parse(input: AnswerInput, signal?: AbortSignal): Promise<ParseResult>;
}

/** Positions must be 1..n with no gaps; drop empty names and later duplicates (case-insensitive). */
export function normalizeParsed(p: ParsedAnswer): ParsedAnswer {
  const seen = new Set<string>();
  const businesses = [...p.businesses]
    .filter((b) => b.name.trim() !== "")
    .sort((a, b) => a.position - b.position)
    .filter((b) => {
      const k = b.name.trim().toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((b, i) => ({ ...b, name: b.name.trim(), position: i + 1 }));
  return { businesses, isRecommendationList: p.isRecommendationList };
}
