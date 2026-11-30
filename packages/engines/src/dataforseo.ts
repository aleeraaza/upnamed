import type { EngineId } from "@upnamed/core";
import { z } from "zod";
import { ProviderError, toEngineError } from "./errors.js";
import { estimateCost, type PriceEntry } from "./pricing.js";
import type { Engine, EngineAnswer, EngineCitation, EngineRequest } from "./types.js";

export interface DataForSeoEngineConfig {
  login: string;
  password: string;
  price: PriceEntry;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}

const BASE = "https://api.dataforseo.com/v3/serp/google";

/**
 * DataForSEO returns many item types; we read only the AI answer item and keep the payload loose
 * (`passthrough`) because the provider adds fields often. Verify against a live response before
 * relying on new fields.
 */
const ReferenceSchema = z.object({
  url: z.string().nullable().optional(),
  domain: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
});
const ItemSchema = z
  .object({
    type: z.string(),
    markdown: z.string().nullable().optional(),
    text: z.string().nullable().optional(),
    references: z.array(ReferenceSchema).nullable().optional(),
  })
  .passthrough();
const ResponseSchema = z.object({
  status_code: z.number(),
  status_message: z.string().optional(),
  tasks: z
    .array(
      z.object({
        status_code: z.number(),
        status_message: z.string().optional(),
        result: z
          .array(z.object({ items: z.array(ItemSchema).nullable().optional() }))
          .nullable()
          .optional(),
      }),
    )
    .optional(),
});

/** Turn location parts into DataForSEO's `location_name` ("Houston,Texas,United States"). */
export function dataForSeoLocationName(
  city: string | undefined,
  region: string | undefined,
  countryName: string,
): string {
  return [city, region, countryName].filter(Boolean).join(",");
}

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  GB: "United Kingdom",
  CA: "Canada",
  AU: "Australia",
  AE: "United Arab Emirates",
};

/** Google AI Overviews (from the organic SERP) or Google AI Mode, via DataForSEO's live SERP API. */
export class DataForSeoEngine implements Engine {
  constructor(
    readonly id: Extract<EngineId, "google_ai_overview" | "google_ai_mode">,
    private readonly config: DataForSeoEngineConfig,
  ) {}

  async ask(req: EngineRequest, signal?: AbortSignal): Promise<EngineAnswer> {
    const started = Date.now();
    const doFetch = this.config.fetchImpl ?? fetch;
    const timeout = AbortSignal.timeout(this.config.timeoutMs);
    const path = this.id === "google_ai_mode" ? "ai_mode/live/advanced" : "organic/live/advanced";
    const countryName = COUNTRY_NAMES[req.locale.country] ?? req.locale.country;
    const task: Record<string, unknown> = {
      keyword: req.question,
      location_name: dataForSeoLocationName(req.locale.city, req.locale.region, countryName),
      language_code: req.locale.language,
      device: "desktop",
    };
    if (this.id === "google_ai_overview") task.load_async_ai_overview = true;

    try {
      const auth = Buffer.from(`${this.config.login}:${this.config.password}`).toString("base64");
      const res = await doFetch(`${BASE}/${path}`, {
        method: "POST",
        headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
        body: JSON.stringify([task]),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!res.ok) {
        throw Object.assign(new Error(`DataForSEO HTTP ${res.status}`), { status: res.status });
      }
      const parsed = ResponseSchema.safeParse(await res.json());
      if (!parsed.success) throw new ProviderError(this.id, "Unexpected DataForSEO response shape");
      const first = parsed.data.tasks?.[0];
      if (!first || first.status_code >= 40000) {
        throw new ProviderError(
          this.id,
          `DataForSEO task failed: ${first?.status_message ?? "no task"}`,
        );
      }
      const items = first.result?.[0]?.items ?? [];
      const ai = items.find(
        (i) => i.type === "ai_overview" || i.type === "ai_mode" || i.type === "ai_answer",
      );
      const citations: EngineCitation[] = [];
      for (const r of ai?.references ?? []) {
        if (!r.url) continue;
        citations.push({ url: r.url, title: r.title ?? undefined, domain: r.domain ?? undefined });
      }
      const usage = { inputTokens: 0, outputTokens: 0, searches: 0 };
      return {
        engine: this.id,
        model:
          this.id === "google_ai_mode"
            ? "dataforseo:google-ai-mode"
            : "dataforseo:google-ai-overview",
        // No AI block for this query means Google showed no AI answer: an empty answer, not an error.
        text: ai?.markdown ?? ai?.text ?? "",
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
