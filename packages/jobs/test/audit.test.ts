import { FakeEngine } from "@upnamed/engines";
import { HeuristicParser } from "@upnamed/parser";
import { describe, expect, it } from "vitest";
import {
  AUDIT_QUESTION_COUNT,
  AuditInputSchema,
  type AuditProgress,
  auditFixes,
  buildAuditQuestions,
  fetchRobotsTxt,
  parseServices,
  runAudit,
} from "../src/audit";

const lawInput = AuditInputSchema.parse({
  vertical: "law",
  businessName: "Sandoval Law",
  website: "sandovallaw.example",
  city: "Houston",
  region: "Texas",
  services: ["immigration", "H-1B"],
  competitor: "Alvarez & Reyes Immigration",
});

describe("audit input", () => {
  it("cleans optional fields and defaults the country", () => {
    const i = AuditInputSchema.parse({
      vertical: "home_services",
      businessName: " Desert Breeze ",
      website: "",
      services: ["AC repair"],
    });
    expect(i).toMatchObject({ businessName: "Desert Breeze", website: undefined, country: "US" });
  });

  it("rejects too many services and unknown verticals", () => {
    expect(
      AuditInputSchema.safeParse({ ...lawInput, services: ["a", "b", "c", "d"] }).success,
    ).toBe(false);
    expect(AuditInputSchema.safeParse({ ...lawInput, vertical: "dentists" }).success).toBe(false);
  });

  it("splits services", () => {
    expect(parseServices("immigration, H-1B visas; green cards, asylum")).toEqual([
      "immigration",
      "H-1B visas",
      "green cards",
    ]);
  });
});

describe("buildAuditQuestions", () => {
  it("asks 5 questions covering every service", () => {
    const qs = buildAuditQuestions(lawInput);
    expect(qs).toHaveLength(AUDIT_QUESTION_COUNT);
    expect(qs.some((q) => q.includes("H-1B"))).toBe(true);
    expect(qs.some((q) => q.includes("immigration"))).toBe(true);
    expect(qs[0]).toBe("best immigration lawyer in Houston");
  });

  it("works for Shopify brands", () => {
    const qs = buildAuditQuestions(
      AuditInputSchema.parse({
        vertical: "shopify",
        businessName: "Lumen Footwear",
        services: ["running shoes"],
        competitor: "Stridewell",
      }),
    );
    expect(qs.length).toBeGreaterThan(2);
    expect(qs).toContain("Lumen Footwear vs Stridewell");
  });
});

describe("auditFixes", () => {
  it("adds robots fixes and source gaps, ranked", () => {
    const fixes = auditFixes(
      [
        { domain: "avvo.com", runs: 12, runsWithoutYou: 10 },
        { domain: "yelp.com", runs: 3, runsWithoutYou: 1 },
      ],
      20,
      "User-agent: GPTBot\nDisallow: /",
    );
    expect(fixes.map((f) => f.key)).toEqual(["robots:GPTBot", "source:avvo.com"]);
    expect(fixes[1]?.impact).toBe(3);
  });

  it("skips robots fixes when the site wasn't checked", () => {
    expect(auditFixes([], 20, undefined)).toEqual([]);
  });
});

describe("runAudit", () => {
  it("runs 5 × 2 engines × 2 attempts on fakes and reports progress", async () => {
    const seen: AuditProgress[] = [];
    const result = await runAudit(lawInput, {
      engines: [new FakeEngine("chatgpt"), new FakeEngine("perplexity")],
      parser: new HeuristicParser(),
      budgetUsd: 0.1,
      fetchRobotsTxt: async () => "User-agent: *\nDisallow: /admin",
      onProgress: (p) => {
        seen.push(structuredClone(p));
      },
      sleep: async () => {},
    });
    expect(result.metrics.runs).toBe(20);
    expect(result.questions).toHaveLength(5);
    expect(result.questions[0]?.perEngine.chatgpt?.runs).toBe(2);
    expect(result.robotsChecked).toBe(true);
    expect(result.costUsd).toBe(0);
    expect(seen.at(-1)?.done).toBe(20);
    const totals = Object.values(seen.at(-1)?.perQuestion ?? {}).map(
      (e) => (e.chatgpt ?? 0) + (e.perplexity ?? 0),
    );
    expect(totals).toEqual([4, 4, 4, 4, 4]);
    expect(result.namedInstead.some((n) => n.isTrackedCompetitor)).toBe(true);
  });
});

describe("fetchRobotsTxt", () => {
  it("treats 404 as no rules and rejects junk hosts", async () => {
    const notFound = (async () => new Response("", { status: 404 })) as typeof fetch;
    expect(await fetchRobotsTxt("https://example.com/about", notFound)).toBe("");
    expect(await fetchRobotsTxt("not a url", notFound)).toBeNull();
  });
});
