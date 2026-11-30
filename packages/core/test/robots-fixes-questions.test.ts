import { describe, expect, it } from "vitest";
import { dedupeFixes, fixScore, rankFixes, robotsFixes, sourceGapFixes } from "../src/fixes.js";
import { expandTemplates, normalizeQuestion } from "../src/questions.js";
import { checkAiCrawlerAccess } from "../src/robots.js";

describe("checkAiCrawlerAccess", () => {
  it("treats a missing robots.txt as open", () => {
    expect(checkAiCrawlerAccess(null).every((c) => !c.blocked && c.decidedBy === "none")).toBe(
      true,
    );
  });

  it("lets a crawler's own group override the wildcard", () => {
    const txt = [
      "User-agent: *",
      "Disallow: /",
      "",
      "User-agent: PerplexityBot",
      "Allow: /",
      "",
      "User-agent: GPTBot # training",
      "User-agent: ClaudeBot",
      "Disallow: /",
    ].join("\n");
    const byUa = Object.fromEntries(checkAiCrawlerAccess(txt).map((c) => [c.userAgent, c]));
    expect(byUa.GPTBot).toMatchObject({ blocked: true, decidedBy: "specific" });
    expect(byUa.ClaudeBot).toMatchObject({ blocked: true, decidedBy: "specific" });
    expect(byUa.PerplexityBot).toMatchObject({ blocked: false, decidedBy: "specific" });
    expect(byUa["OAI-SearchBot"]).toMatchObject({ blocked: true, decidedBy: "wildcard" });
  });

  it("ignores path-only disallows", () => {
    const access = checkAiCrawlerAccess("User-agent: *\nDisallow: /admin\n");
    expect(access.some((a) => a.blocked)).toBe(false);
  });
});

describe("fix ranking", () => {
  it("scores impact against effort", () => {
    // 3 * 100 / (5 + 15) = 15
    expect(fixScore({ impact: 3, effortMinutes: 5 })).toBe(15);
    // 2 * 100 / (45 + 15) ≈ 3.33
    expect(fixScore({ impact: 2, effortMinutes: 45 })).toBeCloseTo(3.333, 2);
  });

  it("ranks quick high-impact work first", () => {
    const ranked = rankFixes([
      { title: "Write H-1B page", impact: 2, effortMinutes: 120 },
      { title: "Unblock GPTBot", impact: 3, effortMinutes: 5 },
      { title: "Claim Avvo", impact: 3, effortMinutes: 30 },
    ]);
    expect(ranked.map((f) => f.title)).toEqual(["Unblock GPTBot", "Claim Avvo", "Write H-1B page"]);
  });

  it("dedupes by key and against existing fixes", () => {
    const out = dedupeFixes([{ key: "a" }, { key: "b" }, { key: "a" }, { key: "c" }], ["c"]);
    expect(out.map((f) => f.key)).toEqual(["a", "b"]);
  });
});

describe("fix generators", () => {
  it("creates one robots fix per blocked crawler", () => {
    const fixes = robotsFixes(checkAiCrawlerAccess("User-agent: GPTBot\nDisallow: /\n"));
    expect(fixes).toHaveLength(1);
    expect(fixes[0]).toMatchObject({ key: "robots:GPTBot", impact: 3, owner: "developer" });
    expect(fixes[0]?.evidence.engines).toEqual(["chatgpt"]);
  });

  it("flags sources where competitors are listed and you aren't", () => {
    const fixes = sourceGapFixes(
      [
        { domain: "avvo.com", runs: 31 },
        { domain: "justia.com", runs: 24 },
        { domain: "reddit.com", runs: 5 },
      ],
      [
        { domain: "avvo.com", selfListed: false, competitorsListed: 3 },
        { domain: "justia.com", selfListed: true, competitorsListed: 2 },
        { domain: "reddit.com", selfListed: false, competitorsListed: 1 },
      ],
      100,
    );
    expect(fixes.map((f) => [f.key, f.impact])).toEqual([
      ["source:avvo.com", 3],
      ["source:reddit.com", 1],
    ]);
  });
});

describe("expandTemplates", () => {
  const templates = [
    { template: "best {service} lawyer in {city}", intent: "discovery" as const },
    { template: "{service} attorney near {neighborhood}", intent: "discovery" as const },
    { template: "how much does a {service} lawyer cost in {city}", intent: "price" as const },
  ];

  it("fills every combination and skips templates with missing variables", () => {
    const qs = expandTemplates(templates, { service: ["H-1B", "asylum"], city: ["Houston"] }, 10);
    expect(qs.map((q) => q.text)).toEqual([
      "best H-1B lawyer in Houston",
      "best asylum lawyer in Houston",
      "how much does a H-1B lawyer cost in Houston",
      "how much does a asylum lawyer cost in Houston",
    ]);
  });

  it("respects the limit and dedupes case-insensitively", () => {
    const qs = expandTemplates(
      [
        { template: "best {x}", intent: "discovery" },
        { template: "Best {x}", intent: "discovery" },
      ],
      { x: ["a", "b", "c"] },
      2,
    );
    expect(qs.map((q) => q.text)).toEqual(["best a", "best b"]);
  });

  it("normalizes questions for the cache key", () => {
    expect(normalizeQuestion("  Best H-1B lawyer in Houston? ")).toBe(
      "best h 1b lawyer in houston",
    );
  });
});
