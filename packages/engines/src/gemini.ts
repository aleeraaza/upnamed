import { GoogleGenAI } from "@google/genai";
import { toEngineError } from "./errors.js";
import { estimateCost, type PriceEntry } from "./pricing.js";
import type { Engine, EngineAnswer, EngineCitation, EngineRequest } from "./types.js";

export interface GeminiEngineConfig {
  apiKey: string;
  model: string;
  price: PriceEntry;
  timeoutMs: number;
}

/**
 * Gemini with Grounding with Google Search.
 * Grounding URIs are Google redirect links; the chunk title carries the source domain, so we keep it.
 * The Gemini API has no location parameter, so the city is added to the question as a user would type it.
 */
export class GeminiEngine implements Engine {
  readonly id = "gemini" as const;
  private readonly client: GoogleGenAI;

  constructor(private readonly config: GeminiEngineConfig) {
    this.client = new GoogleGenAI({ apiKey: config.apiKey });
  }

  async ask(req: EngineRequest, signal?: AbortSignal): Promise<EngineAnswer> {
    const started = Date.now();
    const where = [req.locale.city, req.locale.region, req.locale.country]
      .filter(Boolean)
      .join(", ");
    const contents = where ? `${req.question}\n\n(I'm in ${where}.)` : req.question;
    try {
      const response = await this.client.models.generateContent({
        model: this.config.model,
        contents,
        config: {
          tools: [{ googleSearch: {} }],
          abortSignal: signal,
          httpOptions: { timeout: this.config.timeoutMs },
        },
      });
      const meta = response.candidates?.[0]?.groundingMetadata;
      const citations: EngineCitation[] = [];
      for (const chunk of meta?.groundingChunks ?? []) {
        const uri = chunk.web?.uri;
        if (!uri) continue;
        const title = chunk.web?.title ?? undefined;
        citations.push({
          url: uri,
          title,
          domain: title && !title.includes(" ") ? title : undefined,
        });
      }
      const usage = {
        inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
        outputTokens:
          (response.usageMetadata?.candidatesTokenCount ?? 0) +
          (response.usageMetadata?.thoughtsTokenCount ?? 0),
        searches: meta?.webSearchQueries?.length ?? 0,
      };
      return {
        engine: this.id,
        model: this.config.model,
        text: response.text ?? "",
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
