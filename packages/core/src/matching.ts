import { MATCH_THRESHOLD, REVIEW_THRESHOLD } from "./config.js";
import { normalizeDomain } from "./metrics.js";

/** Words that don't distinguish one business from another. Removed before comparing names. */
const NOISE_WORDS = new Set([
  "the",
  "and",
  "llc",
  "pllc",
  "llp",
  "pc",
  "pa",
  "inc",
  "ltd",
  "limited",
  "co",
  "corp",
  "company",
  "group",
  "law",
  "firm",
  "office",
  "offices",
  "attorney",
  "attorneys",
  "lawyer",
  "lawyers",
  "at",
  "of",
]);

/** Lowercase, `&` → and, strip accents/punctuation and noise words. "Alvarez & Reyes Law Group, PLLC" → "alvarez reyes". */
export function normalizeBusinessName(name: string): string {
  const words = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w !== "" && !NOISE_WORDS.has(w));
  return words.join(" ");
}

/** Jaro-Winkler similarity, 0..1. */
export function jaroWinkler(a: string, b: string): number {
  if (a === b) return a === "" ? 0 : 1;
  if (a === "" || b === "") return 0;
  const window = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const aMatched = new Array<boolean>(a.length).fill(false);
  const bMatched = new Array<boolean>(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    const lo = Math.max(0, i - window);
    const hi = Math.min(b.length - 1, i + window);
    for (let j = lo; j <= hi; j++) {
      if (bMatched[j] || a[i] !== b[j]) continue;
      aMatched[i] = true;
      bMatched[j] = true;
      matches++;
      break;
    }
  }
  if (matches === 0) return 0;
  let transpositions = 0;
  let k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!aMatched[i]) continue;
    while (!bMatched[k]) k++;
    if (a[i] !== b[k]) transpositions++;
    k++;
  }
  const m = matches;
  const jaro = (m / a.length + m / b.length + (m - transpositions / 2) / m) / 3;
  let prefix = 0;
  while (prefix < 4 && prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

export interface MatchCandidate {
  id: string;
  name: string;
  website?: string | null;
  aliases?: string[];
}

export type MatchResult =
  | { status: "match"; id: string; score: number; via: "domain" | "name" }
  | { status: "review"; id: string; score: number }
  | { status: "none" };

/**
 * Decide which known business (if any) a name mentioned in an AI answer refers to.
 * Order: exact domain → exact normalized name/alias → best Jaro-Winkler score.
 */
export function matchBusiness(
  mentionName: string,
  mentionUrl: string | null | undefined,
  candidates: MatchCandidate[],
): MatchResult {
  const mentionDomain = mentionUrl ? normalizeDomain(mentionUrl) : "";
  if (mentionDomain !== "") {
    for (const c of candidates) {
      if (c.website && normalizeDomain(c.website) === mentionDomain) {
        return { status: "match", id: c.id, score: 1, via: "domain" };
      }
    }
  }

  const target = normalizeBusinessName(mentionName);
  if (target === "") return { status: "none" };

  let best: { id: string; score: number } | null = null;
  for (const c of candidates) {
    for (const n of [c.name, ...(c.aliases ?? [])]) {
      const norm = normalizeBusinessName(n);
      if (norm === "") continue;
      if (norm === target) return { status: "match", id: c.id, score: 1, via: "name" };
      const score = jaroWinkler(target, norm);
      if (!best || score > best.score) best = { id: c.id, score };
    }
  }
  if (!best) return { status: "none" };
  const score = Math.round(best.score * 1000) / 1000;
  if (score >= MATCH_THRESHOLD) return { status: "match", id: best.id, score, via: "name" };
  if (score >= REVIEW_THRESHOLD) return { status: "review", id: best.id, score };
  return { status: "none" };
}
