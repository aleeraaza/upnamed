import Anthropic from "@anthropic-ai/sdk";
import { ProviderError, toEngineError } from "./errors.js";
import { estimateCost, type PriceEntry } from "./pricing.js";
import type { Engine, EngineAnswer, EngineCitation, EngineRequest } from "./types.js";

export type ClaudeEffort = "low" | "medium" | "high";

export interface ClaudeEngineConfig {
  apiKey: string;
  model: string;
  effort: ClaudeEffort;
  price: PriceEntry;
  timeoutMs: number;
}

/** Most server-tool continuations a single answer may take (`pause_turn`). */
const MAX_CONTINUATIONS = 3;

/**
 * Claude with the server-side web search tool, asked from the user's location.
 * Server-side refusal fallbacks are on (`fallbacks: "default"`), so a policy decline is
 * retried on a fallback model inside the same call.
 */
export class ClaudeEngine implements Engine {
  readonly id = "claude" as const;
  private readonly client: Anthropic;

  constructor(private readonly config: ClaudeEngineConfig) {
    this.client = new Anthropic({
      apiKey: config.apiKey,
      timeout: config.timeoutMs,
      maxRetries: 1,
    });
  }

  async ask(req: EngineRequest, signal?: AbortSignal): Promise<EngineAnswer> {
    const started = Date.now();
    const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
      { role: "user", content: req.question },
    ];
    const citations: EngineCitation[] = [];
    const textParts: string[] = [];
    const usage = { inputTokens: 0, outputTokens: 0, searches: 0 };
    let model = this.config.model;

    try {
      for (let turn = 0; turn <= MAX_CONTINUATIONS; turn++) {
        const response = await this.client.beta.messages.create(
          {
            model: this.config.model,
            max_tokens: 8000,
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            output_config: { effort: this.config.effort },
            tools: [
              {
                type: "web_search_20260209",
                name: "web_search",
                max_uses: 3,
                user_location: {
                  type: "approximate",
                  country: req.locale.country,
                  ...(req.locale.city ? { city: req.locale.city } : {}),
                  ...(req.locale.region ? { region: req.locale.region } : {}),
                  ...(req.locale.timezone ? { timezone: req.locale.timezone } : {}),
                },
              },
            ],
            messages,
          },
          { signal },
        );
        model = response.model;
        usage.inputTokens += response.usage.input_tokens;
        usage.outputTokens += response.usage.output_tokens;
        usage.searches += response.usage.server_tool_use?.web_search_requests ?? 0;

        for (const block of response.content) {
          if (block.type !== "text") continue;
          textParts.push(block.text);
          for (const c of block.citations ?? []) {
            if (c.type === "web_search_result_location") {
              citations.push({ url: c.url, title: c.title ?? undefined });
            }
          }
        }

        if (response.stop_reason === "refusal") {
          throw new ProviderError(this.id, "Claude declined the question and no fallback answered");
        }
        if (response.stop_reason !== "pause_turn") break;
        messages.push({ role: "assistant", content: response.content });
      }

      return {
        engine: this.id,
        model,
        text: textParts.join(""),
        citations,
        usage,
        costUsd: estimateCost(this.config.price, usage),
        latencyMs: Date.now() - started,
      };
    } catch (error) {
      throw toEngineError(this.id, error);
    }
  }
}
