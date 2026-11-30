import type { EngineId } from "@upnamed/core";
import type { Engine, EngineAnswer, EngineRequest } from "./types.js";

export interface FakeBusiness {
  name: string;
  url?: string;
  /** 0..1 chance of appearing in an answer. */
  weight: number;
}

export interface FakeScenario {
  businesses: FakeBusiness[];
  sources: string[];
}

/** A small default world so the CLI and UI have something to show with no API keys. */
export const DEFAULT_FAKE_SCENARIO: FakeScenario = {
  businesses: [
    { name: "Alvarez & Reyes Immigration", url: "https://alvarezreyes.example", weight: 0.75 },
    { name: "Harbor Point Law Group", url: "https://harborpoint.example", weight: 0.55 },
    { name: "Calloway Visa Partners", weight: 0.4 },
    { name: "Sandoval Law", url: "https://sandovallaw.example", weight: 0.2 },
    { name: "Brightline Immigration", weight: 0.15 },
  ],
  sources: [
    "avvo.com",
    "justia.com",
    "reddit.com",
    "yelp.com",
    "martindale.com",
    "superlawyers.com",
  ],
};

/** FNV-1a, so the same input always gives the same fake answer. */
function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministic 0..1 values from a seed. */
function* random(seed: number): Generator<number> {
  let s = seed || 1;
  while (true) {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    yield ((s >>> 0) % 10_000) / 10_000;
  }
}

/** Offline engine: deterministic answers in the shape real engines return. Used by tests and `ENGINES_MODE=fake`. */
export class FakeEngine implements Engine {
  constructor(
    readonly id: EngineId,
    private readonly scenario: FakeScenario = DEFAULT_FAKE_SCENARIO,
  ) {}

  async ask(req: EngineRequest): Promise<EngineAnswer> {
    const rng = random(hash(`${this.id}|${req.question.toLowerCase()}|${req.attempt}`));
    const next = () => rng.next().value ?? 0;
    const picked = this.scenario.businesses
      .filter((b) => next() < b.weight)
      .map((b) => ({ b, order: next() }))
      .sort((x, y) => x.order - y.order)
      .slice(0, 4)
      .map((x) => x.b);
    const sources = this.scenario.sources.filter(() => next() < 0.45).slice(0, 3);
    const where = req.locale.city ? ` in ${req.locale.city}` : "";

    const text =
      picked.length === 0
        ? `I couldn't find a clear recommendation${where}. Check reviews on legal directories and ask for a consultation.`
        : [
            `Here are some options${where} with strong reviews:`,
            "",
            ...picked.map(
              (b, i) => `${i + 1}. **${b.name}**: often mentioned for responsive service.`,
            ),
          ].join("\n");

    return {
      engine: this.id,
      model: "fake",
      text,
      citations: sources.map((d) => ({ url: `https://${d}/`, title: d, domain: d })),
      usage: { inputTokens: 0, outputTokens: 0, searches: 0 },
      costUsd: 0,
      latencyMs: 1,
    };
  }
}
