import { createDb, type Db, schema, usdToMicros } from "@upnamed/db";
import type { AuditInput, AuditProgress, AuditResult } from "@upnamed/jobs";
import { and, count, desc, eq, gte, ne } from "drizzle-orm";
import type { AuditRecord, AuditStatus, AuditStore } from "./types";

const { audits } = schema;

/** What the `result` jsonb column holds: the result plus progress and question list. */
interface StoredState {
  progress: AuditProgress | null;
  questions: string[];
  result: AuditResult | null;
  error: string | null;
  costUsd: number;
}

function toRecord(row: typeof audits.$inferSelect): AuditRecord {
  const state = (row.result ?? {}) as Partial<StoredState>;
  return {
    id: row.id,
    shareId: row.shareId,
    input: row.input as AuditInput,
    status: row.status === "cancelled" ? "failed" : (row.status as AuditStatus),
    progress: state.progress ?? null,
    questions: state.questions ?? [],
    result: state.result ?? null,
    error: state.error ?? null,
    email: row.email,
    consentAt: row.consentAt?.toISOString() ?? null,
    ipHash: row.ipHash,
    domain: row.domain,
    costUsd: state.costUsd ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Postgres store (Neon). Used when DATABASE_URL is set. */
export class DbAuditStore implements AuditStore {
  private readonly db: Db;

  constructor(databaseUrl: string) {
    this.db = createDb(databaseUrl);
  }

  async create(r: AuditRecord) {
    await this.db.insert(audits).values({
      id: r.id,
      shareId: r.shareId,
      input: r.input,
      status: r.status,
      result: {
        progress: r.progress,
        questions: r.questions,
        result: r.result,
        error: r.error,
        costUsd: r.costUsd,
      } satisfies StoredState,
      ipHash: r.ipHash,
      domain: r.domain,
    });
  }

  async getByShareId(shareId: string) {
    const rows = await this.db.select().from(audits).where(eq(audits.shareId, shareId)).limit(1);
    const row = rows[0];
    return row ? toRecord(row) : null;
  }

  async update(id: string, patch: Partial<AuditRecord>) {
    const rows = await this.db.select().from(audits).where(eq(audits.id, id)).limit(1);
    const row = rows[0];
    if (!row) return;
    const current = toRecord(row);
    const next = { ...current, ...patch };
    await this.db
      .update(audits)
      .set({
        status: next.status,
        result: {
          progress: next.progress,
          questions: next.questions,
          result: next.result,
          error: next.error,
          costUsd: next.costUsd,
        } satisfies StoredState,
        email: next.email,
        consentAt: next.consentAt ? new Date(next.consentAt) : null,
        costMicros: usdToMicros(next.costUsd),
      })
      .where(eq(audits.id, id));
  }

  async countByIpSince(ipHash: string, since: Date) {
    const rows = await this.db
      .select({ n: count() })
      .from(audits)
      .where(and(eq(audits.ipHash, ipHash), gte(audits.createdAt, since)));
    return rows[0]?.n ?? 0;
  }

  async findRecentByDomain(domain: string, since: Date) {
    const rows = await this.db
      .select()
      .from(audits)
      .where(
        and(eq(audits.domain, domain), gte(audits.createdAt, since), ne(audits.status, "failed")),
      )
      .orderBy(desc(audits.createdAt))
      .limit(1);
    const row = rows[0];
    return row ? toRecord(row) : null;
  }
}
