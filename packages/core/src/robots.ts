import { AI_CRAWLERS } from "./config.js";

interface Group {
  agents: string[];
  disallows: string[];
  allows: string[];
}

function parseGroups(robotsTxt: string): Group[] {
  const groups: Group[] = [];
  let current: Group | null = null;
  let lastWasAgent = false;
  for (const rawLine of robotsTxt.split(/\r?\n/)) {
    const line = (rawLine.split("#")[0] ?? "").trim();
    if (line === "") continue;
    const sep = line.indexOf(":");
    if (sep === -1) continue;
    const field = line.slice(0, sep).trim().toLowerCase();
    const value = line.slice(sep + 1).trim();
    if (field === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], disallows: [], allows: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if (field === "disallow") current.disallows.push(value);
    else if (field === "allow") current.allows.push(value);
  }
  return groups;
}

/** True when the group blocks the whole site (`Disallow: /`) and doesn't re-allow the root. */
function blocksRoot(group: Group): boolean {
  return group.disallows.includes("/") && !group.allows.includes("/");
}

export interface CrawlerAccess {
  userAgent: string;
  engine: string;
  label: string;
  blocked: boolean;
  /** Which robots.txt group decided it: the crawler's own group, the `*` group, or none. */
  decidedBy: "specific" | "wildcard" | "none";
}

/**
 * For each known AI crawler, whether robots.txt blocks the whole site.
 * A crawler's own group wins over `User-agent: *` (as in RFC 9309).
 * Path-level rules are ignored: we only flag a full-site block, which is what hides a business.
 */
export function checkAiCrawlerAccess(robotsTxt: string | null): CrawlerAccess[] {
  const groups = robotsTxt ? parseGroups(robotsTxt) : [];
  return AI_CRAWLERS.map((c) => {
    const ua = c.userAgent.toLowerCase();
    const specific = groups.filter((g) => g.agents.includes(ua));
    const wildcard = groups.filter((g) => g.agents.includes("*"));
    const decisive = specific.length > 0 ? specific : wildcard;
    const decidedBy = specific.length > 0 ? "specific" : wildcard.length > 0 ? "wildcard" : "none";
    return {
      userAgent: c.userAgent,
      engine: c.engine,
      label: c.label,
      blocked: decisive.some(blocksRoot),
      decidedBy,
    };
  });
}
