import {
  checkAiCrawlerAccess,
  type EngineId,
  type Fix,
  normalizeDomain,
  rankFixes,
  robotsFixes,
  type ScanMetrics,
} from "@upnamed/core";
import type { Engine } from "@upnamed/engines";
import type { AnswerParser } from "@upnamed/parser";
import { getVertical, starterQuestions, type VerticalId } from "@upnamed/verticals";
import { z } from "zod";
import type { AnswerCache } from "./cache";
import { type RunRecord, runScan } from "./scan";

/** Free audit limits. A paid scan uses the workspace's own settings instead. */
export const AUDIT_QUESTION_COUNT = 5;
export const AUDIT_ATTEMPTS = 2;

const text = (max: number) => z.string().trim().min(1).max(max);

export const AuditInputSchema = z.object({
  vertical: z.enum(["law", "shopify", "home_services"]),
  businessName: text(120),
  website: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v ? v : undefined)),
  city: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? v : undefined)),
  region: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v ? v : undefined)),
  country: z.string().trim().length(2).default("US"),
  services: z.array(text(60)).min(1).max(3),
  competitor: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export type AuditInput = z.infer<typeof AuditInputSchema>;

/** Split "immigration, H-1B visas; green cards" into at most 3 clean services. */
export function parseServices(raw: string): string[] {
  return raw
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 3);
}

/** The 5 questions a free audit asks, built from the industry pack. */
export function buildAuditQuestions(input: AuditInput): string[] {
  const pack = getVertical(input.vertical);
  const city = input.city ? [input.city] : [];
  const varsByVertical: Record<VerticalId, Record<string, string[]>> = {
    law: { service: input.services, city, neighborhood: [], language: [] },
    home_services: { service: input.services, city, neighborhood: [] },
    shopify: {
      product: input.services,
      brand: [input.businessName],
      competitor: input.competitor ? [input.competitor] : [],
      country: [input.country === "US" ? "the US" : input.country],
      useCase: [],
      price: [],
      audience: [],
    },
  };
  const vars = varsByVertical[input.vertical];
  // Interleave services so 5 questions cover more than one service.
  const all = starterQuestions(pack, vars, 50).map((q) => q.text);
  const byService = input.services.map((s) =>
    all.filter((q) => q.toLowerCase().includes(s.toLowerCase())),
  );
  const picked: string[] = [];
  for (let i = 0; picked.length < AUDIT_QUESTION_COUNT && i < 50; i++) {
    for (const list of byService) {
      const q = list[i];
      if (q && !picked.includes(q) && picked.length < AUDIT_QUESTION_COUNT) picked.push(q);
    }
    if (byService.every((l) => i >= l.length)) break;
  }
  for (const q of all) {
    if (picked.length >= AUDIT_QUESTION_COUNT) break;
    if (!picked.includes(q)) picked.push(q);
  }
  return picked;
}

export interface AuditProgress {
  done: number;
  total: number;
  /** questionIndex → engine → answers received. */
  perQuestion: Record<string, Partial<Record<EngineId, number>>>;
}

export interface AuditQuestionResult {
  text: string;
  perEngine: Partial<Record<EngineId, { named: number; runs: number }>>;
  namedInstead: string | null;
}

export interface AuditResult {
  questions: AuditQuestionResult[];
  engines: EngineId[];
  attempts: number;
  metrics: ScanMetrics;
  /** Businesses named instead of the audited one, most frequent first. */
  namedInstead: { name: string; runs: number; isTrackedCompetitor: boolean }[];
  /** Cited domains, with how often they appeared in answers that did not name the business. */
  sources: { domain: string; runs: number; runsWithoutYou: number }[];
  fixes: Fix[];
  costUsd: number;
  failedRuns: number;
  robotsChecked: boolean;
}

export interface RunAuditDeps {
  engines: Engine[];
  parser: AnswerParser;
  budgetUsd: number;
  cache?: AnswerCache;
  /** Fetches robots.txt; return null when missing or unreachable. */
  fetchRobotsTxt?: (website: string) => Promise<string | null>;
  onProgress?: (p: AuditProgress) => void | Promise<void>;
  sleep?: (ms: number) => Promise<void>;
}

function namesFromRuns(runs: RunRecord[]): Map<string, { name: string; runs: number }> {
  const out = new Map<string, { name: string; runs: number }>();
  for (const r of runs) {
    const seen = new Set<string>();
    for (const n of r.unknownNames) {
      const key = n.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const cur = out.get(key);
      out.set(key, { name: cur?.name ?? n, runs: (cur?.runs ?? 0) + 1 });
    }
  }
  return out;
}

/** Fixes a free audit can justify from its own data. */
export function auditFixes(
  sources: AuditResult["sources"],
  totalRuns: number,
  robotsTxt: string | null | undefined,
): Fix[] {
  const fixes: Fix[] = robotsTxt === undefined ? [] : robotsFixes(checkAiCrawlerAccess(robotsTxt));
  for (const s of sources) {
    if (s.runsWithoutYou < 2) continue;
    const share = totalRuns === 0 ? 0 : s.runsWithoutYou / totalRuns;
    fixes.push({
      key: `source:${s.domain}`,
      kind: "listing",
      title: `Get listed on ${s.domain}`,
      impact: share >= 0.25 ? 3 : share >= 0.1 ? 2 : 1,
      effortMinutes: 30,
      owner: "you",
      evidence: { questionIds: [], engines: [], sourceDomain: s.domain },
      steps: [
        `The AI read ${s.domain} in ${s.runsWithoutYou} answers that named someone else.`,
        `Claim or create your profile on ${s.domain} and fill in every field: services, city, photos, hours.`,
        "Ask a few recent clients for a review there.",
      ],
    });
  }
  return rankFixes(fixes);
}

/** Run a free audit end to end. No database: the caller stores progress and the result. */
export async function runAudit(input: AuditInput, deps: RunAuditDeps): Promise<AuditResult> {
  const questionTexts = buildAuditQuestions(input);
  const questions = questionTexts.map((t, i) => ({ id: String(i), text: t }));
  const engines = deps.engines;
  const total = questions.length * engines.length * AUDIT_ATTEMPTS;
  const progress: AuditProgress = { done: 0, total, perQuestion: {} };
  await deps.onProgress?.(progress);

  const robotsPromise =
    input.website && deps.fetchRobotsTxt
      ? deps.fetchRobotsTxt(input.website).catch(() => null)
      : Promise.resolve(undefined);

  const competitors = input.competitor ? [{ id: "c1", name: input.competitor }] : [];
  let lastReport = 0;
  const out = await runScan({
    questions,
    engines,
    parser: deps.parser,
    locale: {
      country: input.country,
      region: input.region,
      city: input.city,
      language: "en",
    },
    self: { name: input.businessName, website: input.website ?? null },
    competitors,
    attempts: AUDIT_ATTEMPTS,
    budgetUsd: deps.budgetUsd,
    concurrencyPerEngine: 2,
    cache: deps.cache,
    sleep: deps.sleep,
    onProgress: (done) => {
      progress.done = done;
      const now = Date.now();
      if (deps.onProgress && (now - lastReport > 700 || done === total)) {
        lastReport = now;
        void deps.onProgress(progress);
      }
    },
    onRunDone: (r) => {
      const q = progress.perQuestion[r.questionId] ?? {};
      q[r.engine] = (q[r.engine] ?? 0) + 1;
      progress.perQuestion[r.questionId] = q;
    },
  });

  const ok = out.runs.filter((r) => r.status === "ok" || r.status === "cached");
  const results = questions.map((q) => {
    const perEngine: AuditQuestionResult["perEngine"] = {};
    for (const e of engines) {
      const runs = ok.filter((r) => r.questionId === q.id && r.engine === e.id);
      const named = runs.filter(isSelfNamed);
      perEngine[e.id] = { named: named.length, runs: runs.length };
    }
    const instead = namesFromRuns(ok.filter((r) => r.questionId === q.id));
    const competitorRuns = ok.filter(
      (r) => r.questionId === q.id && r.mentionEntities.includes("competitor:c1"),
    ).length;
    let namedInstead: string | null = null;
    let best = 0;
    for (const v of instead.values()) {
      if (v.runs > best) {
        best = v.runs;
        namedInstead = v.name;
      }
    }
    if (input.competitor && competitorRuns > best) namedInstead = input.competitor;
    return { text: q.text, perEngine, namedInstead };
  });

  const insteadAll = namesFromRuns(ok);
  const namedInstead = [...insteadAll.values()].map((v) => ({ ...v, isTrackedCompetitor: false }));
  const compRuns = ok.filter((r) => r.mentionEntities.includes("competitor:c1")).length;
  if (input.competitor && compRuns > 0) {
    namedInstead.push({ name: input.competitor, runs: compRuns, isTrackedCompetitor: true });
  }
  namedInstead.sort((a, b) => b.runs - a.runs || a.name.localeCompare(b.name));

  const domainStats = new Map<string, { runs: number; without: number }>();
  for (const r of ok) {
    const domains = new Set(
      (r.answer?.citations ?? [])
        .map((c) => c.domain ?? normalizeDomain(c.url))
        .filter((d) => d !== ""),
    );
    const selfNamed = isSelfNamed(r);
    for (const d of domains) {
      const s = domainStats.get(d) ?? { runs: 0, without: 0 };
      s.runs += 1;
      if (!selfNamed) s.without += 1;
      domainStats.set(d, s);
    }
  }
  const sources = [...domainStats]
    .map(([domain, s]) => ({ domain, runs: s.runs, runsWithoutYou: s.without }))
    .sort(
      (a, b) =>
        b.runsWithoutYou - a.runsWithoutYou || b.runs - a.runs || a.domain.localeCompare(b.domain),
    )
    .slice(0, 10);

  const robotsTxt = await robotsPromise;
  return {
    questions: results,
    engines: engines.map((e) => e.id),
    attempts: AUDIT_ATTEMPTS,
    metrics: out.metrics,
    namedInstead: namedInstead.slice(0, 8),
    sources,
    fixes: auditFixes(sources, ok.length, robotsTxt),
    costUsd: out.costUsd,
    failedRuns: out.failed,
    robotsChecked: robotsTxt !== undefined,
  };
}

function isSelfNamed(r: RunRecord): boolean {
  return r.mentionEntities.includes("self");
}

/** Fetch robots.txt with a short timeout. Missing file (404) means "no rules", returned as "". */
export async function fetchRobotsTxt(
  website: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  const host = normalizeDomain(website);
  if (!host || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return null;
  try {
    const res = await fetchImpl(`https://${host}/robots.txt`, {
      signal: AbortSignal.timeout(5000),
      redirect: "follow",
      headers: { "user-agent": "UpnamedBot/1.0 (+https://upnamed.com/bot)" },
    });
    if (res.status === 404) return "";
    if (!res.ok) return null;
    return (await res.text()).slice(0, 100_000);
  } catch {
    return null;
  }
}
