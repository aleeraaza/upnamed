import { z } from "zod";
import { ProviderError, toEngineError } from "./errors.js";
import { estimateCost, type PriceEntry } from "./pricing.js";
import type { Engine, EngineAnswer, EngineRequest } from "./types.js";

export interface PerplexityEngineConfig {
  apiKey: string;
  model: string;
  price: PriceEntry;
  timeoutMs: number;
  /** Override for tests. */
  fetchImpl?: typeof fetch;
}

const ENDPOINT = "https://api.perplexity.ai/chat/completions";

const ResponseSchema = z.object({
  model: z.string().optional(),
  choices: z
    .array(z.object({ message: z.object({ content: z.string().nullable().optional() }) }))
    .min(1),
  citations: z.array(z.string()).optional(),
  search_results: z
    .array(z.object({ url: z.string(), title: z.string().nullable().optional() }))
    .optional(),
  usage: z
    .object({
      prompt_tokens: z.number().optional(),
      completion_tokens: z.number().optional(),
    })
    .optional(),
});

/** Perplexity Sonar (search-grounded answers) through its chat completions API. */
export class PerplexityEngine implements Engine {
  readonly id = "perplexity" as const;

  constructor(private readonly config: PerplexityEngineConfig) {}

  async ask(req: EngineRequest, signal?: AbortSignal): Promise<EngineAnswer> {
    const started = Date.now();
    const doFetch = this.config.fetchImpl ?? fetch;
    const timeout = AbortSignal.timeout(this.config.timeoutMs);
    try {
      const res = await doFetch(ENDPOINT, {
        method: "POST",
        headers: {
          authorization: `Bearer ${this.config.apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [{ role: "user", content: req.question }],
          web_search_options: {
            search_context_size: "low",
            user_location: {
              country: req.locale.country,
              ...(req.locale.city ? { city: req.locale.city } : {}),
              ...(req.locale.region ? { region: req.locale.region } : {}),
            },
          },
        }),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!res.ok) {
        throw Object.assign(new Error(`Perplexity HTTP ${res.status}`), { status: res.status });
      }
      const parsed = ResponseSchema.safeParse(await res.json());
      if (!parsed.success) throw new ProviderError(this.id, "Unexpected Perplexity response shape");
      const body = parsed.data;

      const fromResults = (body.search_results ?? []).map((r) => ({
        url: r.url,
        title: r.title ?? undefined,
      }));
      const citations =
        fromResults.length > 0 ? fromResults : (body.citations ?? []).map((url) => ({ url }));
      const usage = {
        inputTokens: body.usage?.prompt_tokens ?? 0,
        outputTokens: body.usage?.completion_tokens ?? 0,
        searches: 0,
      };
      return {
        engine: this.id,
        model: body.model ?? this.config.model,
        text: body.choices[0]?.message.content ?? "",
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
