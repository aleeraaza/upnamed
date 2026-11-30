import type { EngineId } from "@upnamed/core";

/**
 * Price table used to estimate cost per call. Prices change: re-check the providers' pricing
 * pages before launch and whenever you change a model. Values are USD.
 *
 * Checked 2026-12-01 against: platform.claude.com/docs/en/about-claude/pricing,
 * developers.openai.com/api/docs/pricing, aistudio.google.com/docs/pricing,
 * docs.perplexity.ai/docs/getting-started/pricing, dataforseo.com/pricing.
 *
 * Token prices for OpenAI and Gemini depend on the model you set in env, so they are read from
 * env (`ENGINE_<NAME>_PRICE_IN` / `_PRICE_OUT`, USD per million tokens) with conservative defaults.
 */
export interface PriceEntry {
  inputPerMTok: number;
  outputPerMTok: number;
  /** Per search / grounding query / request fee. */
  perSearch: number;
  /** Flat fee per request (Perplexity request fee, DataForSEO per SERP). */
  perRequest: number;
}

function num(value: string | undefined, fallback: number): number {
  const n = value === undefined ? Number.NaN : Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function priceFor(engine: EngineId, env: Record<string, string | undefined>): PriceEntry {
  const key = engine.toUpperCase();
  const tokens = (inDefault: number, outDefault: number) => ({
    inputPerMTok: num(env[`ENGINE_${key}_PRICE_IN`], inDefault),
    outputPerMTok: num(env[`ENGINE_${key}_PRICE_OUT`], outDefault),
  });
  switch (engine) {
    case "chatgpt":
      // Web search: $10 / 1k calls + search content tokens at model rates.
      return { ...tokens(2, 8), perSearch: 0.01, perRequest: 0 };
    case "gemini":
      // Grounding (Gemini 3+): $14 / 1k search queries after 5,000 free per month.
      return { ...tokens(0.5, 3), perSearch: 0.014, perRequest: 0 };
    case "perplexity":
      // Sonar, low context: $5 / 1k requests + $1 / MTok in and out.
      return { ...tokens(1, 1), perSearch: 0, perRequest: 0.005 };
    case "claude":
      // Claude Opus 5.5: $4 / $20 per MTok. Web search: $10 / 1k searches.
      return { ...tokens(4, 20), perSearch: 0.01, perRequest: 0 };
    case "google_ai_overview":
    case "google_ai_mode":
      // DataForSEO live mode: ~$0.004 per SERP.
      return {
        inputPerMTok: 0,
        outputPerMTok: 0,
        perSearch: 0,
        perRequest: num(env.DATAFORSEO_PRICE_PER_SERP, 0.004),
      };
  }
}

export function estimateCost(
  price: PriceEntry,
  usage: { inputTokens: number; outputTokens: number; searches: number },
): number {
  const usd =
    (usage.inputTokens * price.inputPerMTok + usage.outputTokens * price.outputPerMTok) /
      1_000_000 +
    usage.searches * price.perSearch +
    price.perRequest;
  return Math.round(usd * 1_000_000) / 1_000_000;
}
