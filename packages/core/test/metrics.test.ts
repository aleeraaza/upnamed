import { describe, expect, it } from "vitest";
import { computeScanMetrics, normalizeDomain, positionWeight } from "../src/metrics.js";
import type { RunResult } from "../src/types.js";

const runs: RunResult[] = [
  {
    questionId: "q1",
    engine: "chatgpt",
    attempt: 1,
    mentions: [
      { entity: "self", position: 1 },
      { entity: "competitor:a", position: 2 },
    ],
    citationDomains: ["avvo.com", "https://www.avvo.com/attorneys/x"],
  },
  {
    questionId: "q1",
    engine: "chatgpt",
    attempt: 2,
    mentions: [{ entity: "competitor:a", position: 1 }],
    citationDomains: ["justia.com"],
  },
  {
    questionId: "q1",
    engine: "perplexity",
    attempt: 1,
    mentions: [
      { entity: "unknown", position: 1 },
      { entity: "self", position: 3 },
    ],
    citationDomains: ["avvo.com"],
  },
  {
    questionId: "q2",
    engine: "chatgpt",
    attempt: 1,
    mentions: [],
    citationDomains: ["reddit.com"],
  },
];

describe("positionWeight", () => {
  it("uses the table and clamps past the end", () => {
    expect(positionWeight(1)).toBe(1);
    expect(positionWeight(2)).toBe(0.8);
    expect(positionWeight(3)).toBe(0.6);
    expect(positionWeight(4)).toBe(0.4);
    expect(positionWeight(9)).toBe(0.4);
    expect(positionWeight(0)).toBe(1);
  });
});

describe("normalizeDomain", () => {
  it("strips scheme, www, path and port", () => {
    expect(normalizeDomain("https://WWW.Avvo.com:443/a/b")).toBe("avvo.com");
    expect(normalizeDomain("  ")).toBe("");
  });
});

describe("computeScanMetrics", () => {
  const m = computeScanMetrics(runs);

  it("computes the headline numbers (hand-checked)", () => {
    // weights: 1.0 + 0 + 0.6 + 0 = 1.6 over 4 runs → 40
    expect(m.runs).toBe(4);
    expect(m.visibilityScore).toBe(40);
    expect(m.mentionRate).toBe(0.5);
    // self 2 mentions, competitor:a 2 mentions → 0.5
    expect(m.shareOfVoice).toBe(0.5);
    expect(m.avgPosition).toBe(2);
    expect(m.mentionsByEntity).toEqual({ self: 2, "competitor:a": 2 });
  });

  it("breaks down by engine", () => {
    expect(m.byEngine.chatgpt).toEqual({ runs: 3, mentionRate: 0.3333, visibilityScore: 33.33 });
    expect(m.byEngine.perplexity).toEqual({ runs: 1, mentionRate: 1, visibilityScore: 60 });
  });

  it("breaks down by question and names who appears instead", () => {
    expect(m.byQuestion.q1).toEqual({
      runs: 3,
      namedRuns: 2,
      mentionRate: 0.6667,
      topOtherEntity: "competitor:a",
    });
    expect(m.byQuestion.q2).toEqual({
      runs: 1,
      namedRuns: 0,
      mentionRate: 0,
      topOtherEntity: null,
    });
  });

  it("counts each source once per run and sorts by count then name", () => {
    expect(m.topSources).toEqual([
      { domain: "avvo.com", runs: 2 },
      { domain: "justia.com", runs: 1 },
      { domain: "reddit.com", runs: 1 },
    ]);
  });

  it("handles an empty scan", () => {
    const e = computeScanMetrics([]);
    expect(e.visibilityScore).toBe(0);
    expect(e.shareOfVoice).toBeNull();
    expect(e.avgPosition).toBeNull();
  });

  it("counts a business named twice in one answer once", () => {
    const d = computeScanMetrics([
      {
        questionId: "q",
        engine: "claude",
        attempt: 1,
        mentions: [
          { entity: "self", position: 2 },
          { entity: "self", position: 4 },
        ],
        citationDomains: [],
      },
    ]);
    expect(d.mentionsByEntity.self).toBe(1);
    expect(d.avgPosition).toBe(2);
    expect(d.visibilityScore).toBe(80);
  });
});
