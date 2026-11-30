import { POSITION_WEIGHTS, TOP_SOURCES_LIMIT } from "./config.js";
import type {
  EngineBreakdown,
  EngineId,
  EntityRef,
  QuestionBreakdown,
  RunResult,
  ScanMetrics,
  SourceCount,
} from "./types.js";

/** Weight for a 1-based position. Position < 1 is treated as 1. */
export function positionWeight(position: number): number {
  const index = Math.max(0, Math.floor(position) - 1);
  const last = POSITION_WEIGHTS[POSITION_WEIGHTS.length - 1] ?? 0;
  return POSITION_WEIGHTS[index] ?? last;
}

/** The best (lowest) position at which `self` was named in a run, or null. */
export function selfPosition(run: RunResult): number | null {
  let best: number | null = null;
  for (const m of run.mentions) {
    if (m.entity === "self" && (best === null || m.position < best)) best = m.position;
  }
  return best;
}

function runWeight(run: RunResult): number {
  const pos = selfPosition(run);
  return pos === null ? 0 : positionWeight(pos);
}

function round(value: number, digits = 4): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

function summarize(runs: RunResult[]): EngineBreakdown {
  if (runs.length === 0) return { runs: 0, mentionRate: 0, visibilityScore: 0 };
  let named = 0;
  let weight = 0;
  for (const r of runs) {
    if (selfPosition(r) !== null) named += 1;
    weight += runWeight(r);
  }
  return {
    runs: runs.length,
    mentionRate: round(named / runs.length),
    visibilityScore: round((100 * weight) / runs.length, 2),
  };
}

/** Lowercase, strip `www.` and any port. Returns "" for empty input. */
export function normalizeDomain(input: string): string {
  let d = input.trim().toLowerCase();
  if (d === "") return "";
  d = d.replace(/^[a-z]+:\/\//, "").split("/")[0] ?? "";
  d = d.split(":")[0] ?? "";
  return d.replace(/^www\./, "");
}

/**
 * Pure metrics for one scan. Every number the UI shows must come from here.
 * Entities are counted once per run (a business named twice in one answer counts once).
 */
export function computeScanMetrics(runs: RunResult[]): ScanMetrics {
  const overall = summarize(runs);

  const mentionsByEntity: Record<string, number> = {};
  const positions: number[] = [];
  const domainRuns = new Map<string, number>();

  const engineRuns = new Map<EngineId, RunResult[]>();
  const questionRuns = new Map<string, RunResult[]>();

  for (const run of runs) {
    const seen = new Set<EntityRef>();
    for (const m of run.mentions) {
      if (m.entity === "unknown" || seen.has(m.entity)) continue;
      seen.add(m.entity);
      mentionsByEntity[m.entity] = (mentionsByEntity[m.entity] ?? 0) + 1;
    }
    const pos = selfPosition(run);
    if (pos !== null) positions.push(pos);

    const domains = new Set(run.citationDomains.map(normalizeDomain).filter((d) => d !== ""));
    for (const d of domains) domainRuns.set(d, (domainRuns.get(d) ?? 0) + 1);

    engineRuns.set(run.engine, [...(engineRuns.get(run.engine) ?? []), run]);
    questionRuns.set(run.questionId, [...(questionRuns.get(run.questionId) ?? []), run]);
  }

  const totalTracked = Object.values(mentionsByEntity).reduce((a, b) => a + b, 0);
  const selfMentions = mentionsByEntity.self ?? 0;

  const byEngine: Partial<Record<EngineId, EngineBreakdown>> = {};
  for (const [engine, list] of engineRuns) byEngine[engine] = summarize(list);

  const byQuestion: Record<string, QuestionBreakdown> = {};
  for (const [questionId, list] of questionRuns) {
    const others = new Map<EntityRef, number>();
    let named = 0;
    for (const r of list) {
      if (selfPosition(r) !== null) named += 1;
      const seen = new Set<EntityRef>();
      for (const m of r.mentions) {
        if (m.entity === "self" || m.entity === "unknown" || seen.has(m.entity)) continue;
        seen.add(m.entity);
        others.set(m.entity, (others.get(m.entity) ?? 0) + 1);
      }
    }
    let top: EntityRef | null = null;
    let topCount = 0;
    for (const [entity, count] of [...others].sort((a, b) => a[0].localeCompare(b[0]))) {
      if (count > topCount) {
        top = entity;
        topCount = count;
      }
    }
    byQuestion[questionId] = {
      runs: list.length,
      namedRuns: named,
      mentionRate: round(named / list.length),
      topOtherEntity: top,
    };
  }

  const topSources: SourceCount[] = [...domainRuns]
    .map(([domain, count]) => ({ domain, runs: count }))
    .sort((a, b) => b.runs - a.runs || a.domain.localeCompare(b.domain))
    .slice(0, TOP_SOURCES_LIMIT);

  return {
    runs: overall.runs,
    visibilityScore: overall.visibilityScore,
    mentionRate: overall.mentionRate,
    shareOfVoice: totalTracked === 0 ? null : round(selfMentions / totalTracked),
    avgPosition:
      positions.length === 0
        ? null
        : round(positions.reduce((a, b) => a + b, 0) / positions.length, 2),
    mentionsByEntity,
    byEngine,
    byQuestion,
    topSources,
  };
}
