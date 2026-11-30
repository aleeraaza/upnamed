import { normalizeBusinessName } from "@upnamed/core";
import type { ParsedAnswer } from "./schema.js";

export interface EvalCase {
  id: string;
  question: string;
  answer: string;
  /** Hand-labelled business names in order of appearance. */
  expected: string[];
  /** "synthetic" until replaced with real, anonymised engine answers. */
  source: "real" | "synthetic";
}

export interface EvalScore {
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  /** Cases where every expected name was found in the right order. */
  exactOrder: number;
  precision: number;
  recall: number;
  f1: number;
}

/** Name-level precision/recall/F1 using the same normalisation as matching. */
export function scoreExtraction(cases: EvalCase[], outputs: ParsedAnswer[]): EvalScore {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let exactOrder = 0;
  cases.forEach((c, i) => {
    const expected = c.expected.map(normalizeBusinessName);
    const got = (outputs[i]?.businesses ?? []).map((b) => normalizeBusinessName(b.name));
    const exp = new Set(expected);
    const gotSet = new Set(got);
    for (const g of gotSet) exp.has(g) ? tp++ : fp++;
    for (const e of exp) if (!gotSet.has(e)) fn++;
    if (expected.join("|") === got.join("|")) exactOrder++;
  });
  const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return {
    truePositives: tp,
    falsePositives: fp,
    falseNegatives: fn,
    exactOrder,
    precision: r(precision),
    recall: r(recall),
    f1: r(f1),
  };
}
