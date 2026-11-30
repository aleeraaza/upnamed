/** Every AI answer source Upnamed can ask. Keep in sync with `ENGINE_IDS`. */
export const ENGINE_IDS = [
  "chatgpt",
  "gemini",
  "perplexity",
  "claude",
  "google_ai_overview",
  "google_ai_mode",
] as const;

export type EngineId = (typeof ENGINE_IDS)[number];

/** Who a mention refers to: the tracked business itself, a known competitor id, or someone untracked. */
export type EntityRef = "self" | "unknown" | `competitor:${string}`;

export interface RunMention {
  entity: EntityRef;
  /** 1-based order of first appearance in the answer. */
  position: number;
}

/** One question × one engine × one attempt, after parsing and matching. */
export interface RunResult {
  questionId: string;
  engine: EngineId;
  attempt: number;
  mentions: RunMention[];
  citationDomains: string[];
}

export interface EngineBreakdown {
  runs: number;
  mentionRate: number;
  visibilityScore: number;
}

export interface QuestionBreakdown {
  runs: number;
  namedRuns: number;
  mentionRate: number;
  /** The entity named most often for this question that is not `self`, if any. */
  topOtherEntity: EntityRef | null;
}

export interface SourceCount {
  domain: string;
  /** Number of runs whose answer cited this domain at least once. */
  runs: number;
}

export interface ScanMetrics {
  runs: number;
  /** 0..100, position-weighted. */
  visibilityScore: number;
  /** 0..1 share of runs that named the business. */
  mentionRate: number;
  /** 0..1 share of all tracked-entity mentions that were the business. Null when nobody tracked was named. */
  shareOfVoice: number | null;
  /** Mean position when named. Null when never named. */
  avgPosition: number | null;
  /** Mentions per tracked entity, including `self`. */
  mentionsByEntity: Record<string, number>;
  byEngine: Partial<Record<EngineId, EngineBreakdown>>;
  byQuestion: Record<string, QuestionBreakdown>;
  topSources: SourceCount[];
}
