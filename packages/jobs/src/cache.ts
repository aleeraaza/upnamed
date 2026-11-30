import { type EngineId, normalizeQuestion } from "@upnamed/core";
import type { EngineAnswer, EngineLocale } from "@upnamed/engines";

/**
 * Shared answer cache. Two workspaces asking the same question, in the same place, on the same
 * engine, in the same ISO week, share one paid call. The DB-backed version uses the same key.
 */
export interface AnswerCache {
  get(key: string): Promise<EngineAnswer | undefined>;
  set(key: string, answer: EngineAnswer): Promise<void>;
}

/** ISO-8601 week, e.g. "2026-W49". */
export function isoWeek(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function answerCacheKey(
  engine: EngineId,
  question: string,
  locale: EngineLocale,
  attempt: number,
  week: string,
): string {
  const place = [locale.country, locale.region ?? "", locale.city ?? "", locale.language]
    .map((p) => p.toLowerCase())
    .join("/");
  return [engine, normalizeQuestion(question), place, `a${attempt}`, week].join("|");
}

export class MemoryAnswerCache implements AnswerCache {
  private readonly map = new Map<string, EngineAnswer>();
  async get(key: string) {
    return this.map.get(key);
  }
  async set(key: string, answer: EngineAnswer) {
    this.map.set(key, answer);
  }
  get size() {
    return this.map.size;
  }
}
