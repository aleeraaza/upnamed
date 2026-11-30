import OpenAI from "openai";
import { toEngineError } from "./errors.js";
import { estimateCost, type PriceEntry } from "./pricing.js";
import type { Engine, EngineAnswer, EngineCitation, EngineRequest } from "./types.js";

export interface OpenAIEngineConfig {
  apiKey: string;
  model: string;
  price: PriceEntry;
  timeoutMs: number;
}

/** ChatGPT via the Responses API with the web search tool, asked from the user's location. */
export class OpenAIEngine implements Engine {
  readonly id = "chatgpt" as const;
  private readonly client: OpenAI;

  constructor(private readonly config: OpenAIEngineConfig) {
    this.client = new OpenAI({ apiKey: config.apiKey, timeout: config.timeoutMs, maxRetries: 1 });
  }

  async ask(req: EngineRequest, signal?: AbortSignal): Promise<EngineAnswer> {
    const started = Date.now();
    try {
      const response = await this.client.responses.create(
        {
          model: this.config.model,
          input: req.question,
          tools: [
            {
              type: "web_search",
              search_context_size: "low",
              user_location: {
                type: "approximate",
                country: req.locale.country,
                ...(req.locale.city ? { city: req.locale.city } : {}),
                ...(req.locale.region ? { region: req.locale.region } : {}),
                ...(req.locale.timezone ? { timezone: req.locale.timezone } : {}),
              },
            },
          ],
          store: false,
        },
        { signal },
      );

      const citations: EngineCitation[] = [];
      let searches = 0;
      for (const item of response.output) {
        if (item.type === "web_search_call") searches += 1;
        if (item.type !== "message") continue;
        for (const part of item.content) {
          if (part.type !== "output_text") continue;
          for (const a of part.annotations) {
            if (a.type === "url_citation") citations.push({ url: a.url, title: a.title });
          }
        }
      }
      const usage = {
        inputTokens: response.usage?.input_tokens ?? 0,
        outputTokens: response.usage?.output_tokens ?? 0,
        searches,
      };
      return {
        engine: this.id,
        model: this.config.model,
        text: response.output_text,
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
