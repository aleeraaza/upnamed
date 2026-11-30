import {
  computeScanMetrics,
  type EngineId,
  type EntityRef,
  type MatchCandidate,
  matchBusiness,
  normalizeDomain,
  type RunResult,
  type ScanMetrics,
} from "@upnamed/core";
import {
  type Engine,
  type EngineAnswer,
  EngineConfigError,
  type EngineLocale,
  RateLimitedError,
} from "@upnamed/engines";
import type { AnswerParser, ParseResult } from "@upnamed/parser";
import { type AnswerCache, answerCacheKey, isoWeek } from "./cache";

export interface ScanQuestion {
  id: string;
  text: string;
}

export interface TrackedBusiness {
  name: string;
  website?: string | null;
  aliases?: string[];
}

export interface TrackedCompetitor extends TrackedBusiness {
  id: string;
}

export interface ScanInput {
  questions: ScanQuestion[];
  engines: Engine[];
  parser: AnswerParser;
  locale: EngineLocale;
  self: TrackedBusiness;
  competitors: TrackedCompetitor[];
  attempts: number;
  /** Stop starting new runs once spend reaches this. Runs already in flight still finish. */
  budgetUsd: number;
  /** Max parallel calls per engine (provider rate limits differ). Default 3. */
  concurrencyPerEngine?: number;
  cache?: AnswerCache;
  now?: Date;
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
  /** Called after each run finishes (any status), before `onProgress`. */
  onRunDone?: (record: RunRecord) => void;
  /** Injected for tests so retries don't actually wait. */
  sleep?: (ms: number) => Promise<void>;
}

export type RunStatus = "ok" | "cached" | "failed" | "skipped_budget";

export interface RunRecord {
  questionId: string;
  engine: EngineId;
  attempt: number;
  status: RunStatus;
  answer?: EngineAnswer;
  parse?: ParseResult;
  /** Names the matcher wasn't sure about, for the user to confirm once. */
  needsReview: { name: string; candidateId: string; score: number }[];
  unknownNames: string[];
  /** Entities named in this answer (`self`, `competitor:<id>`, `unknown`), in answer order. */
  mentionEntities: EntityRef[];
  error?: string;
  costUsd: number;
}

export interface ScanOutput {
  runs: RunRecord[];
  metrics: ScanMetrics;
  costUsd: number;
  failed: number;
  skipped: number;
}

const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 2_000;

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function askWithRetry(
  engine: Engine,
  question: string,
  locale: EngineLocale,
  attempt: number,
  sleep: (ms: number) => Promise<void>,
  signal?: AbortSignal,
): Promise<EngineAnswer> {
  let lastError: unknown;
  for (let i = 0; i <= MAX_RETRIES; i++) {
    try {
      return await engine.ask({ question, locale, attempt }, signal);
    } catch (error) {
      lastError = error;
      if (error instanceof EngineConfigError || signal?.aborted) throw error;
      if (i === MAX_RETRIES) break;
      const wait = BASE_BACKOFF_MS * 2 ** i * (error instanceof RateLimitedError ? 2 : 1);
      await sleep(wait);
    }
  }
  throw lastError;
}

/** Map parsed business names to `self`, a competitor, or `unknown`. */
export function toRunResult(
  record: Pick<RunRecord, "questionId" | "engine" | "attempt" | "answer" | "parse">,
  self: TrackedBusiness,
  competitors: TrackedCompetitor[],
): { result: RunResult; needsReview: RunRecord["needsReview"]; unknownNames: string[] } {
  const candidates: MatchCandidate[] = [
    { id: "self", name: self.name, website: self.website ?? null, aliases: self.aliases ?? [] },
    ...competitors.map((c) => ({
      id: `competitor:${c.id}`,
      name: c.name,
      website: c.website ?? null,
      aliases: c.aliases ?? [],
    })),
  ];
  const needsReview: RunRecord["needsReview"] = [];
  const unknownNames: string[] = [];
  const mentions = (record.parse?.parsed.businesses ?? []).map((b) => {
    const m = matchBusiness(b.name, b.url, candidates);
    let entity: EntityRef = "unknown";
    if (m.status === "match") entity = m.id as EntityRef;
    else if (m.status === "review")
      needsReview.push({ name: b.name, candidateId: m.id, score: m.score });
    if (entity === "unknown") unknownNames.push(b.name);
    return { entity, position: b.position };
  });
  const citationDomains = (record.answer?.citations ?? []).map(
    (c) => c.domain ?? normalizeDomain(c.url),
  );
  return {
    result: {
      questionId: record.questionId,
      engine: record.engine,
      attempt: record.attempt,
      mentions,
      citationDomains,
    },
    needsReview,
    unknownNames,
  };
}

/**
 * Ask every question on every engine `attempts` times, parse and match each answer, and compute
 * metrics. Pure orchestration: no database. The Trigger.dev task wraps this and persists results.
 */
export async function runScan(input: ScanInput): Promise<ScanOutput> {
  const sleep = input.sleep ?? defaultSleep;
  const week = isoWeek(input.now ?? new Date());
  const perEngine = input.concurrencyPerEngine ?? 3;
  let spent = 0;
  let done = 0;

  const jobs = input.engines.flatMap((engine) =>
    input.questions.flatMap((q) =>
      Array.from({ length: input.attempts }, (_, i) => ({ engine, q, attempt: i + 1 })),
    ),
  );
  const total = jobs.length;
  const records: RunRecord[] = [];

  async function runOne(job: (typeof jobs)[number]): Promise<RunRecord> {
    const base = { questionId: job.q.id, engine: job.engine.id, attempt: job.attempt };
    if (spent >= input.budgetUsd) {
      return {
        ...base,
        status: "skipped_budget",
        needsReview: [],
        unknownNames: [],
        mentionEntities: [],
        costUsd: 0,
      };
    }
    try {
      const key = answerCacheKey(job.engine.id, job.q.text, input.locale, job.attempt, week);
      const cached = input.cache ? await input.cache.get(key) : undefined;
      const answer =
        cached ??
        (await askWithRetry(
          job.engine,
          job.q.text,
          input.locale,
          job.attempt,
          sleep,
          input.signal,
        ));
      if (!cached) {
        spent += answer.costUsd;
        await input.cache?.set(key, answer);
      }
      const parse = await input.parser.parse(
        { question: job.q.text, text: answer.text },
        input.signal,
      );
      spent += parse.costUsd;
      const { result, needsReview, unknownNames } = toRunResult(
        { ...base, answer, parse },
        input.self,
        input.competitors,
      );
      return {
        ...base,
        status: cached ? "cached" : "ok",
        answer,
        parse,
        needsReview,
        unknownNames,
        mentionEntities: result.mentions.map((m) => m.entity),
        costUsd: (cached ? 0 : answer.costUsd) + parse.costUsd,
      };
    } catch (error) {
      if (error instanceof EngineConfigError) throw error;
      return {
        ...base,
        status: "failed",
        needsReview: [],
        unknownNames: [],
        mentionEntities: [],
        error: error instanceof Error ? error.message : String(error),
        costUsd: 0,
      };
    }
  }

  // One worker pool per engine, so a slow or rate-limited provider doesn't block the others.
  await Promise.all(
    input.engines.map(async (engine) => {
      const queue = jobs.filter((j) => j.engine === engine);
      const workers = Array.from({ length: Math.min(perEngine, queue.length) }, async () => {
        while (queue.length > 0) {
          const job = queue.shift();
          if (!job) break;
          const record = await runOne(job);
          records.push(record);
          input.onRunDone?.(record);
          done += 1;
          input.onProgress?.(done, total);
        }
      });
      await Promise.all(workers);
    }),
  );

  const order = (r: RunRecord) =>
    `${r.engine}|${r.questionId}|${String(r.attempt).padStart(3, "0")}`;
  records.sort((a, b) => order(a).localeCompare(order(b)));
  const results = records
    .filter((r) => r.status === "ok" || r.status === "cached")
    .map((r) => toRunResult(r, input.self, input.competitors).result);

  return {
    runs: records,
    metrics: computeScanMetrics(results),
    costUsd: Math.round(spent * 1_000_000) / 1_000_000,
    failed: records.filter((r) => r.status === "failed").length,
    skipped: records.filter((r) => r.status === "skipped_budget").length,
  };
}
