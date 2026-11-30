import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AuditRecord, AuditStore } from "./types";

/**
 * Local development store: one JSON file per audit under `.data/audits` at the repo root.
 * Used automatically when DATABASE_URL is not set. Not for production (serverless disks are ephemeral).
 */
export class FileAuditStore implements AuditStore {
  /** Writes run one at a time so concurrent progress updates can't interleave. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly dir: string) {}

  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.queue.then(fn, fn);
    this.queue = next.catch(() => undefined);
    return next;
  }

  private file(shareId: string) {
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(shareId)) throw new Error("Bad share id");
    return path.join(this.dir, `${shareId}.json`);
  }

  private async write(record: AuditRecord) {
    await mkdir(this.dir, { recursive: true });
    const target = this.file(record.shareId);
    const tmp = `${target}.${randomUUID()}.tmp`;
    await writeFile(tmp, JSON.stringify(record), "utf8");
    await rename(tmp, target);
  }

  private async all(): Promise<AuditRecord[]> {
    let names: string[] = [];
    try {
      names = await readdir(this.dir);
    } catch {
      return [];
    }
    const out: AuditRecord[] = [];
    for (const n of names.filter((n) => n.endsWith(".json"))) {
      try {
        out.push(JSON.parse(await readFile(path.join(this.dir, n), "utf8")) as AuditRecord);
      } catch {
        // Skip a half-written file.
      }
    }
    return out;
  }

  async create(record: AuditRecord) {
    await this.serial(() => this.write(record));
  }

  async getByShareId(shareId: string) {
    try {
      return JSON.parse(await readFile(this.file(shareId), "utf8")) as AuditRecord;
    } catch {
      return null;
    }
  }

  async update(id: string, patch: Partial<AuditRecord>) {
    await this.serial(async () => {
      const record = (await this.all()).find((r) => r.id === id);
      if (!record) return;
      await this.write({ ...record, ...patch, updatedAt: new Date().toISOString() });
    });
  }

  async countByIpSince(ipHash: string, since: Date) {
    return (await this.all()).filter((r) => r.ipHash === ipHash && new Date(r.createdAt) >= since)
      .length;
  }

  async findRecentByDomain(domain: string, since: Date) {
    const matches = (await this.all())
      .filter((r) => r.domain === domain && r.status !== "failed" && new Date(r.createdAt) >= since)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return matches[0] ?? null;
  }
}
