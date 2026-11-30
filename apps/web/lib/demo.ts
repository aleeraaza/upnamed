import { ENGINE_IDS, type EngineId, type Fix, rankFixes } from "@upnamed/core";
import { FakeEngine } from "@upnamed/engines";
import { auditFixes, MemoryAnswerCache, runScan } from "@upnamed/jobs";
import { HeuristicParser } from "@upnamed/parser";
import { LAW_PACK, starterQuestions } from "@upnamed/verticals";
import { cacheLife } from "next/cache";

/**
 * The demo workspace shown at /app until accounts exist. It runs the real scan pipeline
 * on the offline fake engines, so every number goes through the same code as a paid scan.
 */
export interface DemoWorkspace {
  name: string;
  place: string;
  vertical: string;
  engines: EngineId[];
  metrics: Awaited<ReturnType<typeof runScan>>["metrics"];
  questions: {
    id: string;
    text: string;
    byEngine: Partial<Record<EngineId, { named: number; runs: number }>>;
    namedInstead: string;
  }[];
  shareOfVoice: { name: string; mentions: number; you: boolean }[];
  fixes: Fix[];
}

const COMPETITORS = [
  { id: "a", name: "Alvarez & Reyes Immigration" },
  { id: "b", name: "Harbor Point Law Group" },
  { id: "c", name: "Calloway Visa Partners" },
];

export async function getDemoWorkspace(): Promise<DemoWorkspace> {
  "use cache";
  cacheLife("days");

  const questions = starterQuestions(LAW_PACK, {
    service: ["immigration", "H-1B", "green card"],
    city: ["Houston"],
    neighborhood: ["Midtown"],
    language: ["Spanish"],
  })
    .slice(0, 12)
    .map((q, i) => ({ id: `q${i + 1}`, text: q.text }));

  const engines = ENGINE_IDS.map((id) => new FakeEngine(id));
  const out = await runScan({
    questions,
    engines,
    parser: new HeuristicParser(),
    locale: { country: "US", region: "Texas", city: "Houston", language: "en" },
    self: { name: "Sandoval Law", website: "https://sandovallaw.example" },
    competitors: COMPETITORS,
    attempts: 3,
    budgetUsd: 1,
    cache: new MemoryAnswerCache(),
    sleep: async () => {},
  });

  const nameOf = (entity: string | null) => {
    if (entity === null) return "—";
    if (entity === "self") return "Sandoval Law";
    return COMPETITORS.find((c) => `competitor:${c.id}` === entity)?.name ?? "Another firm";
  };

  const ok = out.runs.filter((r) => r.status === "ok" || r.status === "cached");
  const rows = questions.map((q) => {
    const byEngine: DemoWorkspace["questions"][number]["byEngine"] = {};
    for (const e of ENGINE_IDS) {
      const runs = ok.filter((r) => r.questionId === q.id && r.engine === e);
      byEngine[e] = {
        named: runs.filter((r) => r.mentionEntities.includes("self")).length,
        runs: runs.length,
      };
    }
    return {
      id: q.id,
      text: q.text,
      byEngine,
      namedInstead: nameOf(out.metrics.byQuestion[q.id]?.topOtherEntity ?? null),
    };
  });

  const shareOfVoice = Object.entries(out.metrics.mentionsByEntity)
    .map(([entity, mentions]) => ({ name: nameOf(entity), mentions, you: entity === "self" }))
    .sort((a, b) => b.mentions - a.mentions);

  const sources = out.metrics.topSources.map((s) => ({
    domain: s.domain,
    runs: s.runs,
    runsWithoutYou: Math.round(s.runs * (1 - out.metrics.mentionRate)),
  }));
  const fixes = rankFixes(
    auditFixes(
      sources,
      out.metrics.runs,
      "User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /",
    ),
  );

  return {
    name: "Sandoval Law",
    place: "Houston, TX",
    vertical: "Immigration law",
    engines: [...ENGINE_IDS],
    metrics: out.metrics,
    questions: rows,
    shareOfVoice,
    fixes,
  };
}
