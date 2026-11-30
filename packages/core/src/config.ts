/**
 * Tunable numbers live here, never inline. Change a value only with a test that shows why.
 */

/** Weight of a mention by its position in the answer. Index 0 = position 1. Positions past the end use the last value. */
export const POSITION_WEIGHTS: readonly number[] = [1, 0.8, 0.6, 0.4];

/** How many top cited domains a scan reports. */
export const TOP_SOURCES_LIMIT = 15;

/** Name matching thresholds (Jaro-Winkler on normalized names). */
export const MATCH_THRESHOLD = 0.92;
export const REVIEW_THRESHOLD = 0.85;

/** Fix ranking: score = impact * FIX_IMPACT_SCALE / (effortMinutes + FIX_EFFORT_OFFSET). */
export const FIX_IMPACT_SCALE = 100;
export const FIX_EFFORT_OFFSET = 15;

/** Crawlers that feed AI answer engines. Blocking these in robots.txt hides the site from that engine. */
export const AI_CRAWLERS = [
  { userAgent: "GPTBot", engine: "chatgpt", label: "OpenAI training crawler" },
  { userAgent: "OAI-SearchBot", engine: "chatgpt", label: "ChatGPT search" },
  { userAgent: "ChatGPT-User", engine: "chatgpt", label: "ChatGPT browsing" },
  { userAgent: "PerplexityBot", engine: "perplexity", label: "Perplexity" },
  { userAgent: "ClaudeBot", engine: "claude", label: "Claude" },
  { userAgent: "Claude-SearchBot", engine: "claude", label: "Claude search" },
  { userAgent: "Google-Extended", engine: "gemini", label: "Gemini" },
] as const;
