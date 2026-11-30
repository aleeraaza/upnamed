import { describe, expect, it } from "vitest";
import { jaroWinkler, matchBusiness, normalizeBusinessName } from "../src/matching.js";

describe("normalizeBusinessName", () => {
  it("drops legal suffixes, punctuation and noise words", () => {
    expect(normalizeBusinessName("Alvarez & Reyes Law Group, PLLC")).toBe("alvarez reyes");
    expect(normalizeBusinessName("The Sandoval Law Firm")).toBe("sandoval");
    expect(normalizeBusinessName("Café Lumière")).toBe("cafe lumiere");
  });
});

describe("jaroWinkler", () => {
  it("matches the textbook values", () => {
    expect(jaroWinkler("martha", "marhta")).toBeCloseTo(0.9611, 3);
    expect(jaroWinkler("dixon", "dicksonx")).toBeCloseTo(0.8133, 3);
    expect(jaroWinkler("abc", "abc")).toBe(1);
    expect(jaroWinkler("", "abc")).toBe(0);
  });
});

describe("matchBusiness", () => {
  const candidates = [
    { id: "self", name: "Sandoval Law", website: "https://sandovallaw.com" },
    { id: "a", name: "Alvarez & Reyes Immigration", aliases: ["A&R Immigration"] },
    { id: "b", name: "Harbor Point Law Group" },
  ];

  it("matches on domain first", () => {
    expect(
      matchBusiness("Some Other Name", "http://www.sandovallaw.com/contact", candidates),
    ).toEqual({
      status: "match",
      id: "self",
      score: 1,
      via: "domain",
    });
  });

  it("matches exact normalized names and aliases", () => {
    expect(matchBusiness("Sandoval Law Firm, PC", null, candidates)).toMatchObject({
      status: "match",
      id: "self",
    });
    expect(matchBusiness("A & R Immigration", null, candidates)).toMatchObject({
      status: "match",
      id: "a",
    });
  });

  it("matches close spellings and sends near-misses to review", () => {
    expect(matchBusiness("Harbour Point Law Group", null, candidates)).toMatchObject({
      status: "match",
      id: "b",
    });
    expect(matchBusiness("Harbor Pointe Legal", null, candidates).status).not.toBe("none");
  });

  it("returns none for unrelated names", () => {
    expect(matchBusiness("Brightline Immigration", null, candidates)).toEqual({ status: "none" });
    expect(matchBusiness("LLC", null, candidates)).toEqual({ status: "none" });
  });
});
