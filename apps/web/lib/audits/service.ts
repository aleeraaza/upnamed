import { createHash, randomBytes, randomUUID } from "node:crypto";
import path from "node:path";
import { normalizeDomain } from "@upnamed/core";
import { createEngines, parseEngineList } from "@upnamed/engines";
import {
  type AuditInput,
  buildAuditQuestions,
  fetchRobotsTxt,
  MemoryAnswerCache,
  runAudit,
} from "@upnamed/jobs";
import { type AnswerParser, ClaudeParser, HeuristicParser } from "@upnamed/parser";
import { env } from "../env";
import { DbAuditStore } from "./db-store";
import { FileAuditStore } from "./file-store";
import type { AuditRecord, AuditStore } from "./types";

const DAY_MS = 86_400_000;

let store: AuditStore | undefined;

export function auditStore(): AuditStore {
  if (store) return store;
  const url = env().DATABASE_URL;
  store = url
    ? new DbAuditStore(url)
    : new FileAuditStore(path.resolve(process.cwd(), "../../.data/audits"));
  return store;
}

/** Answers shared across free audits in this process (same question, place, engine, week). */
const sharedCache = new MemoryAnswerCache();

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${env().AUDIT_IP_SALT}:${ip}`).digest("hex").slice(0, 32);
}

function newShareId(): string {
  return randomBytes(9).toString("base64url");
}

export type CreateAuditOutcome =
  | { kind: "created"; shareId: string; record: AuditRecord }
  | { kind: "reused"; shareId: string }
  | { kind: "rate_limited" };

/**
 * Create an audit row, applying the free-audit limits:
 * a domain audited in the last 24h reuses that result; an IP gets AUDITS_PER_IP_PER_DAY per day.
 */
export async function createAudit(input: AuditInput, ip: string): Promise<CreateAuditOutcome> {
  const s = auditStore();
  const since = new Date(Date.now() - DAY_MS);
  const domain = input.website ? normalizeDomain(input.website) || null : null;
  if (domain) {
    const recent = await s.findRecentByDomain(domain, since);
    if (recent) return { kind: "reused", shareId: recent.shareId };
  }
  const ipHash = hashIp(ip);
  if ((await s.countByIpSince(ipHash, since)) >= env().AUDITS_PER_IP_PER_DAY) {
    return { kind: "rate_limited" };
  }
  const now = new Date().toISOString();
  const record: AuditRecord = {
    id: randomUUID(),
    shareId: newShareId(),
    input,
    status: "queued",
    progress: null,
    questions: buildAuditQuestions(input),
    result: null,
    error: null,
    email: null,
    consentAt: null,
    ipHash,
    domain,
    costUsd: 0,
    createdAt: now,
    updatedAt: now,
  };
  await s.create(record);
  return { kind: "created", shareId: record.shareId, record };
}

function makeParser(): AnswerParser {
  const e = env();
  if (e.ENGINES_MODE === "live" && e.ANTHROPIC_API_KEY && e.PARSER_MODEL) {
    return new ClaudeParser({
      apiKey: e.ANTHROPIC_API_KEY,
      model: e.PARSER_MODEL,
      priceInPerMTok: e.PARSER_PRICE_IN,
      priceOutPerMTok: e.PARSER_PRICE_OUT,
    });
  }
  return new HeuristicParser();
}

/**
 * Run the audit and save progress + result. Called after the response is sent (`after()`).
 * TODO(phase 2): move to a Trigger.dev task so long runs survive function timeouts.
 */
export async function executeAudit(record: AuditRecord): Promise<void> {
  const s = auditStore();
  const e = env();
  try {
    const engines = createEngines(parseEngineList(e.AUDIT_ENGINES), e.ENGINES_MODE, process.env);
    await s.update(record.id, { status: "running" });
    const result = await runAudit(record.input, {
      engines,
      parser: makeParser(),
      budgetUsd: e.AUDIT_BUDGET_USD,
      cache: sharedCache,
      fetchRobotsTxt: (site) => fetchRobotsTxt(site),
      onProgress: (progress) => s.update(record.id, { progress: structuredClone(progress) }),
    });
    await s.update(record.id, {
      status: result.metrics.runs === 0 ? "failed" : "done",
      result,
      costUsd: result.costUsd,
      error: result.metrics.runs === 0 ? "No engine answered. Please try again later." : null,
    });
  } catch (error) {
    console.error("audit failed", {
      id: record.id,
      error: error instanceof Error ? error.message : error,
    });
    await s.update(record.id, {
      status: "failed",
      error: "Something went wrong while asking the AI engines. Please try again.",
    });
  }
}

/** Fixes past the first two stay hidden until the visitor leaves an email. */
export const FREE_FIXES_SHOWN = 2;

export async function unlockAudit(shareId: string, email: string): Promise<AuditRecord | null> {
  const s = auditStore();
  const record = await s.getByShareId(shareId);
  if (record?.status !== "done") return null;
  await s.update(record.id, { email, consentAt: new Date().toISOString() });
  return { ...record, email };
}
