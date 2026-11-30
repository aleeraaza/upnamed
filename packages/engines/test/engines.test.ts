import { describe, expect, it } from "vitest";
import { DataForSeoEngine } from "../src/dataforseo.js";
import { EngineConfigError, RateLimitedError, toEngineError } from "../src/errors.js";
import { FakeEngine } from "../src/fake.js";
import { PerplexityEngine } from "../src/perplexity.js";
import { estimateCost, priceFor } from "../src/pricing.js";
import { createEngines, createLiveEngine, parseEngineList } from "../src/registry.js";

const locale = { country: "US", region: "Texas", city: "Houston", language: "en" };

function jsonFetch(body: unknown, status = 200): typeof fetch {
  return (async () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    })) as typeof fetch;
}

describe("FakeEngine", () => {
  it("is deterministic per engine, question and attempt", async () => {
    const e = new FakeEngine("chatgpt");
    const a = await e.ask({ question: "Best immigration lawyer", locale, attempt: 1 });
    const b = await e.ask({ question: "best IMMIGRATION lawyer", locale, attempt: 1 });
    expect(a.text).toBe(b.text);
    expect(a.costUsd).toBe(0);
  });

  it("varies between attempts", async () => {
    const e = new FakeEngine("gemini");
    const texts = new Set<string>();
    for (let i = 1; i <= 6; i++) {
      texts.add((await e.ask({ question: "asylum lawyer", locale, attempt: i })).text);
    }
    expect(texts.size).toBeGreaterThan(1);
  });
});

describe("pricing", () => {
  it("adds tokens, searches and request fees", () => {
    // 10k in * $4 + 1k out * $20 = 0.04 + 0.02, plus 2 searches * $0.01
    expect(
      estimateCost(priceFor("claude", {}), {
        inputTokens: 10_000,
        outputTokens: 1_000,
        searches: 2,
      }),
    ).toBe(0.08);
    // Perplexity: request fee only when no tokens
    expect(
      estimateCost(priceFor("perplexity", {}), { inputTokens: 0, outputTokens: 0, searches: 0 }),
    ).toBe(0.005);
  });

  it("reads model token prices from env", () => {
    expect(priceFor("chatgpt", { ENGINE_CHATGPT_PRICE_IN: "1.25" }).inputPerMTok).toBe(1.25);
    expect(priceFor("chatgpt", { ENGINE_CHATGPT_PRICE_IN: "nope" }).inputPerMTok).toBe(2);
  });
});

describe("registry", () => {
  it("parses engine lists", () => {
    expect(parseEngineList("all")).toHaveLength(6);
    expect(parseEngineList("chatgpt, perplexity")).toEqual(["chatgpt", "perplexity"]);
    expect(() => parseEngineList("bing")).toThrow(/Unknown engine/);
  });

  it("uses fakes in fake mode and needs no keys", () => {
    const engines = createEngines(["chatgpt", "claude"], "fake", {});
    expect(engines.map((e) => e.id)).toEqual(["chatgpt", "claude"]);
  });

  it("refuses to build a live engine without its env", () => {
    expect(() => createLiveEngine("claude", { ANTHROPIC_API_KEY: "k" })).toThrow(EngineConfigError);
  });
});

describe("errors", () => {
  it("maps HTTP 429 to RateLimitedError", () => {
    expect(
      toEngineError("chatgpt", Object.assign(new Error("slow down"), { status: 429 })),
    ).toBeInstanceOf(RateLimitedError);
  });
});

describe("PerplexityEngine (mocked HTTP)", () => {
  const price = priceFor("perplexity", {});

  it("reads text, search results and usage", async () => {
    const engine = new PerplexityEngine({
      apiKey: "k",
      model: "sonar",
      price,
      timeoutMs: 5000,
      fetchImpl: jsonFetch({
        model: "sonar",
        choices: [{ message: { content: "1. Alvarez & Reyes" } }],
        search_results: [{ url: "https://www.avvo.com/x", title: "Avvo" }],
        usage: { prompt_tokens: 1000, completion_tokens: 1000 },
      }),
    });
    const a = await engine.ask({ question: "q", locale, attempt: 1 });
    expect(a.text).toBe("1. Alvarez & Reyes");
    expect(a.citations).toEqual([{ url: "https://www.avvo.com/x", title: "Avvo" }]);
    // $0.005 request + 2k tokens * $1/M = 0.007
    expect(a.costUsd).toBe(0.007);
  });

  it("maps HTTP errors", async () => {
    const engine = new PerplexityEngine({
      apiKey: "k",
      model: "sonar",
      price,
      timeoutMs: 5000,
      fetchImpl: jsonFetch({}, 429),
    });
    await expect(engine.ask({ question: "q", locale, attempt: 1 })).rejects.toBeInstanceOf(
      RateLimitedError,
    );
  });
});

describe("DataForSeoEngine (mocked HTTP)", () => {
  it("extracts the AI overview text and references", async () => {
    const engine = new DataForSeoEngine("google_ai_overview", {
      login: "l",
      password: "p",
      price: priceFor("google_ai_overview", {}),
      timeoutMs: 5000,
      fetchImpl: jsonFetch({
        status_code: 20000,
        tasks: [
          {
            status_code: 20000,
            result: [
              {
                items: [
                  { type: "organic", text: "ignored" },
                  {
                    type: "ai_overview",
                    markdown: "Top firms include **Harbor Point Law Group**.",
                    references: [
                      { url: "https://justia.com/a", domain: "justia.com", title: "Justia" },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
    });
    const a = await engine.ask({ question: "q", locale, attempt: 1 });
    expect(a.text).toContain("Harbor Point");
    expect(a.citations[0]).toEqual({
      url: "https://justia.com/a",
      title: "Justia",
      domain: "justia.com",
    });
    expect(a.costUsd).toBe(0.004);
  });

  it("returns an empty answer when Google shows no AI block", async () => {
    const engine = new DataForSeoEngine("google_ai_mode", {
      login: "l",
      password: "p",
      price: priceFor("google_ai_mode", {}),
      timeoutMs: 5000,
      fetchImpl: jsonFetch({
        status_code: 20000,
        tasks: [{ status_code: 20000, result: [{ items: [] }] }],
      }),
    });
    expect((await engine.ask({ question: "q", locale, attempt: 1 })).text).toBe("");
  });
});
