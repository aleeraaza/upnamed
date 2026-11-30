import { ENGINE_IDS, type EngineId } from "@upnamed/core";
import { type ClaudeEffort, ClaudeEngine } from "./claude.js";
import { DataForSeoEngine } from "./dataforseo.js";
import { EngineConfigError } from "./errors.js";
import { FakeEngine } from "./fake.js";
import { GeminiEngine } from "./gemini.js";
import { OpenAIEngine } from "./openai.js";
import { PerplexityEngine } from "./perplexity.js";
import { priceFor } from "./pricing.js";
import type { Engine } from "./types.js";

export type EnginesMode = "fake" | "live";
type Env = Record<string, string | undefined>;

const DEFAULT_TIMEOUT_MS = 90_000;

function required(engine: EngineId, env: Env, ...names: string[]): string[] {
  const missing = names.filter((n) => !env[n]);
  if (missing.length > 0) {
    throw new EngineConfigError(engine, `Missing env for ${engine}: ${missing.join(", ")}`);
  }
  return names.map((n) => env[n] ?? "");
}

function effort(value: string | undefined): ClaudeEffort {
  return value === "medium" || value === "high" ? value : "low";
}

/** Build one live engine from env. Throws `EngineConfigError` if a key or model is missing. */
export function createLiveEngine(id: EngineId, env: Env): Engine {
  const timeoutMs = Number(env.ENGINE_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const price = priceFor(id, env);
  switch (id) {
    case "chatgpt": {
      const [apiKey, model] = required(id, env, "OPENAI_API_KEY", "ENGINE_CHATGPT_MODEL");
      return new OpenAIEngine({ apiKey: apiKey ?? "", model: model ?? "", price, timeoutMs });
    }
    case "gemini": {
      const [apiKey, model] = required(id, env, "GEMINI_API_KEY", "ENGINE_GEMINI_MODEL");
      return new GeminiEngine({ apiKey: apiKey ?? "", model: model ?? "", price, timeoutMs });
    }
    case "perplexity": {
      const [apiKey, model] = required(id, env, "PERPLEXITY_API_KEY", "ENGINE_PERPLEXITY_MODEL");
      return new PerplexityEngine({ apiKey: apiKey ?? "", model: model ?? "", price, timeoutMs });
    }
    case "claude": {
      const [apiKey, model] = required(id, env, "ANTHROPIC_API_KEY", "ENGINE_CLAUDE_MODEL");
      return new ClaudeEngine({
        apiKey: apiKey ?? "",
        model: model ?? "",
        effort: effort(env.ENGINE_CLAUDE_EFFORT),
        price,
        timeoutMs,
      });
    }
    case "google_ai_overview":
    case "google_ai_mode": {
      const [login, password] = required(id, env, "DATAFORSEO_LOGIN", "DATAFORSEO_PASSWORD");
      return new DataForSeoEngine(id, {
        login: login ?? "",
        password: password ?? "",
        price,
        timeoutMs,
      });
    }
  }
}

/** Parse a comma list like "chatgpt,perplexity" or "all". Unknown names are an error. */
export function parseEngineList(value: string | undefined): EngineId[] {
  if (!value || value.trim() === "all") return [...ENGINE_IDS];
  const ids = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const unknown = ids.filter((id) => !(ENGINE_IDS as readonly string[]).includes(id));
  if (unknown.length > 0) throw new Error(`Unknown engine(s): ${unknown.join(", ")}`);
  return ids as EngineId[];
}

/** Engines to use for a scan. `fake` mode never touches the network. */
export function createEngines(ids: EngineId[], mode: EnginesMode, env: Env): Engine[] {
  return ids.map((id) => (mode === "fake" ? new FakeEngine(id) : createLiveEngine(id, env)));
}
