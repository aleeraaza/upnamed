import type { EngineId } from "@upnamed/core";
import {
  type Engine,
  type EngineAnswer,
  EngineConfigError,
  FakeEngine,
  RateLimitedError,
} from "@upnamed/engines";
import { HeuristicParser } from "@upnamed/parser";
import { describe, expect, it } from "vitest";
import { answerCacheKey, isoWeek, MemoryAnswerCache } from "../src/cache.js";
import { runScan } from "../src/scan.js";

const locale = { country: "US", region: "Texas", city: "Houston", language: "en" };
const noSleep = async () => {};

/** Engine that returns a fixed answer and counts calls. */
class ScriptedEngine implements Engine {
  calls = 0;
  constructor(
    readonly id: EngineId,
    private readonly text: string,
    private readonly cost = 0.01,
    private readonly failFirst = 0,
  ) {}
  async ask(): Promise<EngineAnswer> {
    this.calls++;
    if (this.calls <= this.failFirst) throw new RateLimitedError(this.id, "429");
    return {
      engine: this.id,
      model: "scripted",
      text: this.text,
      citations: [{ url: "https://www.avvo.com/x" }],
      usage: { inputTokens: 0, outputTokens: 0, searches: 0 },
      costUsd: this.cost,
      latencyMs: 1,
    };
  }
}

const answer =
  "1. **Alvarez & Reyes Immigration**: fast.\n2. **Sandoval Law PLLC**: bilingual.\n3. **Brightline Immigration**: new.";
const self = { name: "Sandoval Law", website: "https://sandovallaw.example" };
const competitors = [{ id: "a", name: "Alvarez & Reyes Immigration" }];

describe("runScan", () => {
  it("matches self and competitors and computes metrics", async () => {
    const out = await runScan({
      questions: [{ id: "q1", text: "best immigration lawyer in Houston" }],
      engines: [new ScriptedEngine("chatgpt", answer)],
      parser: new HeuristicParser(),
      locale,
      self,
      competitors,
      attempts: 2,
      budgetUsd: 1,
      sleep: noSleep,
    });
    expect(out.runs).toHaveLength(2);
    expect(out.metrics.mentionRate).toBe(1);
    // self is always 2nd → weight 0.8
    expect(out.metrics.visibilityScore).toBe(80);
    expect(out.metrics.mentionsByEntity).toEqual({ "competitor:a": 2, self: 2 });
    expect(out.runs[0]?.unknownNames).toEqual(["Brightline Immigration"]);
    expect(out.metrics.topSources).toEqual([{ domain: "avvo.com", runs: 2 }]);
    expect(out.costUsd).toBe(0.02);
  });

  it("retries rate limits and stops at the budget", async () => {
    const flaky = new ScriptedEngine("perplexity", answer, 0.5, 2);
    const out = await runScan({
      questions: [
        { id: "q1", text: "a" },
        { id: "q2", text: "b" },
        { id: "q3", text: "c" },
      ],
      engines: [flaky],
      parser: new HeuristicParser(),
      locale,
      self,
      competitors,
      attempts: 1,
      budgetUsd: 0.9,
      concurrencyPerEngine: 1,
      sleep: noSleep,
    });
    expect(out.runs.map((r) => r.status)).toEqual(["ok", "ok", "skipped_budget"]);
    expect(out.skipped).toBe(1);
    expect(flaky.calls).toBe(4); // 2 failures + 2 successes
  });

  it("serves repeat questions from the cache within the same week", async () => {
    const cache = new MemoryAnswerCache();
    const engine = new ScriptedEngine("claude", answer);
    const input = {
      questions: [{ id: "q1", text: "Best immigration lawyer in Houston?" }],
      engines: [engine],
      parser: new HeuristicParser(),
      locale,
      self,
      competitors,
      attempts: 1,
      budgetUsd: 1,
      cache,
      now: new Date("2026-12-01T10:00:00Z"),
      sleep: noSleep,
    };
    await runScan(input);
    const second = await runScan({
      ...input,
      questions: [{ id: "q9", text: "best immigration lawyer in houston" }],
    });
    expect(engine.calls).toBe(1);
    expect(second.runs[0]?.status).toBe("cached");
    expect(second.costUsd).toBe(0);
  });

  it("fails fast on missing configuration", async () => {
    const broken: Engine = {
      id: "gemini",
      ask: async () => {
        throw new EngineConfigError("gemini", "no key");
      },
    };
    await expect(
      runScan({
        questions: [{ id: "q1", text: "x" }],
        engines: [broken],
        parser: new HeuristicParser(),
        locale,
        self,
        competitors,
        attempts: 1,
        budgetUsd: 1,
        sleep: noSleep,
      }),
    ).rejects.toBeInstanceOf(EngineConfigError);
  });

  it("runs end to end on the fake engines", async () => {
    const out = await runScan({
      questions: [
        { id: "q1", text: "best immigration lawyer in Houston" },
        { id: "q2", text: "H-1B lawyer Houston" },
      ],
      engines: [new FakeEngine("chatgpt"), new FakeEngine("perplexity")],
      parser: new HeuristicParser(),
      locale,
      self: { name: "Sandoval Law" },
      competitors: [
        { id: "a", name: "Alvarez & Reyes Immigration" },
        { id: "b", name: "Harbor Point Law Group" },
      ],
      attempts: 3,
      budgetUsd: 1,
      sleep: noSleep,
    });
    expect(out.runs).toHaveLength(12);
    expect(out.failed).toBe(0);
    expect(Object.keys(out.metrics.byEngine).sort()).toEqual(["chatgpt", "perplexity"]);
  });
});

describe("cache keys", () => {
  it("uses ISO weeks", () => {
    expect(isoWeek(new Date("2026-12-01T00:00:00Z"))).toBe("2026-W49");
    expect(isoWeek(new Date("2027-01-01T00:00:00Z"))).toBe("2026-W53");
  });

  it("normalises question text and place", () => {
    const a = answerCacheKey("chatgpt", "Best H-1B lawyer?", locale, 1, "2026-W49");
    const b = answerCacheKey(
      "chatgpt",
      "best h-1b LAWYER",
      { ...locale, city: "HOUSTON" },
      1,
      "2026-W49",
    );
    expect(a).toBe(b);
  });
});
