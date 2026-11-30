import type { EngineId } from "@upnamed/core";

export interface EngineLocale {
  /** ISO 3166-1 alpha-2, e.g. "US". */
  country: string;
  region?: string;
  city?: string;
  /** BCP 47 language, e.g. "en". */
  language: string;
  /** IANA time zone, e.g. "America/Chicago". Optional. */
  timezone?: string;
}

export interface EngineRequest {
  question: string;
  locale: EngineLocale;
  /** 1..n. Engines are asked several times because answers vary. */
  attempt: number;
}

export interface EngineCitation {
  url: string;
  title?: string;
  /** Pre-resolved domain when the URL is a redirect (Gemini returns redirect URLs and puts the domain in the title). */
  domain?: string;
}

export interface EngineUsage {
  inputTokens: number;
  outputTokens: number;
  searches: number;
}

export interface EngineAnswer {
  engine: EngineId;
  /** Exact model id or product used, from config. */
  model: string;
  text: string;
  citations: EngineCitation[];
  usage: EngineUsage;
  /** Estimated USD cost from the price table in `pricing.ts`. */
  costUsd: number;
  latencyMs: number;
}

export interface Engine {
  readonly id: EngineId;
  ask(req: EngineRequest, signal?: AbortSignal): Promise<EngineAnswer>;
}
