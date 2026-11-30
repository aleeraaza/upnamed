import { describe, expect, it } from "vitest";
import { getVertical, LAW_PACK, starterQuestions, VERTICALS } from "../src/index.js";

describe("vertical packs", () => {
  it("every pack has templates, sources and compliance notes", () => {
    for (const pack of Object.values(VERTICALS)) {
      expect(pack.questionTemplates.length).toBeGreaterThan(4);
      expect(pack.keySources.length).toBeGreaterThan(4);
      expect(pack.complianceNotes.length).toBeGreaterThan(0);
    }
  });

  it("builds law questions for a city and services", () => {
    const qs = starterQuestions(LAW_PACK, {
      service: ["immigration", "H-1B"],
      city: ["Houston"],
      neighborhood: ["Midtown"],
      language: ["Spanish"],
    });
    expect(qs.length).toBe(20);
    expect(qs[0]?.text).toBe("best immigration lawyer in Houston");
    expect(qs.some((q) => q.text === "Spanish-speaking H-1B lawyer in Houston")).toBe(true);
  });

  it("rejects unknown verticals", () => {
    expect(getVertical("shopify").id).toBe("shopify");
    expect(() => getVertical("dentists")).toThrow(/Unknown vertical/);
  });
});
