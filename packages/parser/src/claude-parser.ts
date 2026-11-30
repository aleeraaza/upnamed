import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { heuristicExtract } from "./heuristic.js";
import { EXTRACTION_SYSTEM, extractionUserMessage } from "./prompt.js";
import {
  type AnswerInput,
  type AnswerParser,
  normalizeParsed,
  PARSER_VERSION,
  ParsedAnswerSchema,
  type ParseResult,
} from "./schema.js";

export interface ClaudeParserConfig {
  apiKey: string;
  model: string;
  /** USD per million tokens, for cost logging. */
  priceInPerMTok: number;
  priceOutPerMTok: number;
  timeoutMs?: number;
}

/**
 * LLM extraction with structured output. On any failure (refusal, invalid output, API error)
 * it falls back to the heuristic parser so a scan never stops on one bad answer.
 */
export class ClaudeParser implements AnswerParser {
  private readonly client: Anthropic;

  constructor(private readonly config: ClaudeParserConfig) {
    this.client = new Anthropic({
      apiKey: config.apiKey,
      timeout: config.timeoutMs ?? 60_000,
      maxRetries: 2,
    });
  }

  async parse(input: AnswerInput, signal?: AbortSignal): Promise<ParseResult> {
    if (input.text.trim() === "") {
      return {
        parsed: { businesses: [], isRecommendationList: false },
        parserVersion: PARSER_VERSION,
        method: "llm",
        costUsd: 0,
      };
    }
    try {
      const message = await this.client.beta.messages.parse(
        {
          model: this.config.model,
          max_tokens: 4000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "low", format: betaZodOutputFormat(ParsedAnswerSchema) },
          system: EXTRACTION_SYSTEM,
          messages: [{ role: "user", content: extractionUserMessage(input.question, input.text) }],
        },
        { signal },
      );
      const costUsd =
        (message.usage.input_tokens * this.config.priceInPerMTok +
          message.usage.output_tokens * this.config.priceOutPerMTok) /
        1_000_000;
      if (message.stop_reason === "refusal" || message.parsed_output === null) {
        return this.fallback(input, costUsd);
      }
      return {
        parsed: normalizeParsed(message.parsed_output),
        parserVersion: PARSER_VERSION,
        method: "llm",
        costUsd,
      };
    } catch (error) {
      if (signal?.aborted) throw error;
      return this.fallback(input, 0);
    }
  }

  private fallback(input: AnswerInput, costUsd: number): ParseResult {
    return {
      parsed: heuristicExtract(input.text),
      parserVersion: `${PARSER_VERSION}+heuristic`,
      method: "heuristic",
      costUsd,
    };
  }
}
