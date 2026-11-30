import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type EvalCase, scoreExtraction } from "../src/evaluate.js";
import { heuristicExtract } from "../src/heuristic.js";
import { normalizeParsed } from "../src/schema.js";

const cases = JSON.parse(
  readFileSync(new URL("../eval/cases.json", import.meta.url), "utf8"),
) as EvalCase[];

describe("heuristicExtract", () => {
  it("passes the eval set", () => {
    const outputs = cases.map((c) => heuristicExtract(c.answer));
    const score = scoreExtraction(cases, outputs);
    expect(score.f1).toBeGreaterThanOrEqual(0.95);
    expect(score.exactOrder).toBe(cases.length);
  });

  it("marks negative mentions", () => {
    const p = heuristicExtract(cases.find((c) => c.id === "home-negative")?.answer ?? "");
    expect(p.businesses.find((b) => b.name === "Valley Air Pros")?.sentiment).toBe("negative");
    expect(p.businesses.find((b) => b.name === "Coolpoint HVAC")?.sentiment).toBe("positive");
  });

  it("ignores bolded labels like Tip", () => {
    const p = heuristicExtract("**Tip:** ask for a quote.\n**Note**: prices vary.");
    expect(p.businesses).toEqual([]);
    expect(p.isRecommendationList).toBe(false);
  });
});

describe("normalizeParsed", () => {
  it("re-numbers positions and drops duplicates and blanks", () => {
    const p = normalizeParsed({
      isRecommendationList: true,
      businesses: [
        { name: "B Co", position: 3, sentiment: "neutral", reason: null, url: null },
        { name: " ", position: 1, sentiment: "neutral", reason: null, url: null },
        { name: "A Co", position: 2, sentiment: "positive", reason: null, url: null },
        { name: "a co", position: 5, sentiment: "positive", reason: null, url: null },
      ],
    });
    expect(p.businesses.map((b) => [b.name, b.position])).toEqual([
      ["A Co", 1],
      ["B Co", 2],
    ]);
  });
});

describe("scoreExtraction", () => {
  it("computes precision, recall and F1", () => {
    const c: EvalCase[] = [
      { id: "x", question: "", answer: "", expected: ["A Co", "B Co"], source: "synthetic" },
    ];
    const s = scoreExtraction(c, [
      {
        isRecommendationList: true,
        businesses: [
          { name: "A Co", position: 1, sentiment: "positive", reason: null, url: null },
          { name: "C Co", position: 2, sentiment: "positive", reason: null, url: null },
        ],
      },
    ]);
    expect([s.precision, s.recall, s.f1]).toEqual([0.5, 0.5, 0.5]);
  });
});
