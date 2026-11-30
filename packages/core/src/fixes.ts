import { z } from "zod";
import { FIX_EFFORT_OFFSET, FIX_IMPACT_SCALE } from "./config.js";
import type { CrawlerAccess } from "./robots.js";
import { ENGINE_IDS, type SourceCount } from "./types.js";

export const FixSchema = z.object({
  /** Stable key used to dedupe the same fix across scans, e.g. `robots:GPTBot` or `source:avvo.com`. */
  key: z.string().min(1),
  kind: z.enum(["listing", "website", "content", "reviews"]),
  title: z.string().min(1),
  impact: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  effortMinutes: z.number().int().positive(),
  owner: z.enum(["you", "developer", "upnamed"]),
  evidence: z.object({
    questionIds: z.array(z.string()),
    engines: z.array(z.enum(ENGINE_IDS)),
    sourceDomain: z.string().optional(),
  }),
  steps: z.array(z.string()),
  draft: z.object({ format: z.enum(["markdown", "html", "json-ld"]), body: z.string() }).optional(),
});

export type Fix = z.infer<typeof FixSchema>;

/** Higher = do first. */
export function fixScore(fix: Pick<Fix, "impact" | "effortMinutes">): number {
  return (fix.impact * FIX_IMPACT_SCALE) / (fix.effortMinutes + FIX_EFFORT_OFFSET);
}

/** Sort by score (desc), then title for a stable order. Returns a new array. */
export function rankFixes<T extends Pick<Fix, "impact" | "effortMinutes" | "title">>(
  fixes: T[],
): T[] {
  return [...fixes].sort((a, b) => fixScore(b) - fixScore(a) || a.title.localeCompare(b.title));
}

/** Keep the first fix per key, drop keys that are already open or done. */
export function dedupeFixes<T extends Pick<Fix, "key">>(
  fixes: T[],
  existingKeys: Iterable<string>,
): T[] {
  const seen = new Set(existingKeys);
  const out: T[] = [];
  for (const f of fixes) {
    if (seen.has(f.key)) continue;
    seen.add(f.key);
    out.push(f);
  }
  return out;
}

/** One fix per engine whose crawler is blocked site-wide. */
export function robotsFixes(access: CrawlerAccess[]): Fix[] {
  const blocked = access.filter((a) => a.blocked);
  return blocked.map((a) => ({
    key: `robots:${a.userAgent}`,
    kind: "website",
    title: `Unblock ${a.userAgent} in robots.txt`,
    impact: 3,
    effortMinutes: 5,
    owner: "developer",
    evidence: {
      questionIds: [],
      engines: ENGINE_IDS.filter((e) => e === a.engine),
      sourceDomain: undefined,
    },
    steps: [
      "Open robots.txt at the root of your website.",
      a.decidedBy === "wildcard"
        ? `Your "User-agent: *" rule blocks every crawler. Add a group "User-agent: ${a.userAgent}" with "Allow: /".`
        : `Find the "User-agent: ${a.userAgent}" group and remove "Disallow: /".`,
      "Save, then re-run the site check in Upnamed.",
    ],
  }));
}

export interface SourceListing {
  domain: string;
  selfListed: boolean;
  competitorsListed: number;
}

/**
 * A cited source where at least one competitor is listed and the business isn't.
 * Impact grows with how many runs cited the source.
 */
export function sourceGapFixes(
  sources: SourceCount[],
  listings: SourceListing[],
  totalRuns: number,
): Fix[] {
  const byDomain = new Map(listings.map((l) => [l.domain, l]));
  const out: Fix[] = [];
  for (const s of sources) {
    const l = byDomain.get(s.domain);
    if (!l || l.selfListed || l.competitorsListed === 0) continue;
    const share = totalRuns === 0 ? 0 : s.runs / totalRuns;
    const impact = share >= 0.2 ? 3 : share >= 0.08 ? 2 : 1;
    out.push({
      key: `source:${s.domain}`,
      kind: "listing",
      title: `Get listed on ${s.domain}`,
      impact,
      effortMinutes: 30,
      owner: "you",
      evidence: { questionIds: [], engines: [], sourceDomain: s.domain },
      steps: [
        `AI answers cited ${s.domain} in ${s.runs} of ${totalRuns} runs.`,
        `${l.competitorsListed} of your competitors are listed there and you aren't.`,
        `Create or claim your profile on ${s.domain} and complete every field.`,
      ],
    });
  }
  return out;
}
