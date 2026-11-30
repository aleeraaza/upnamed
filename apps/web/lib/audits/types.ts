import type { AuditInput, AuditProgress, AuditResult } from "@upnamed/jobs";

export type AuditStatus = "queued" | "running" | "done" | "failed";

export interface AuditRecord {
  id: string;
  shareId: string;
  input: AuditInput;
  status: AuditStatus;
  progress: AuditProgress | null;
  /** Question texts, known as soon as the audit starts (shown on the progress screen). */
  questions: string[];
  result: AuditResult | null;
  error: string | null;
  email: string | null;
  consentAt: string | null;
  ipHash: string;
  domain: string | null;
  costUsd: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuditStore {
  create(record: AuditRecord): Promise<void>;
  getByShareId(shareId: string): Promise<AuditRecord | null>;
  update(id: string, patch: Partial<Omit<AuditRecord, "id" | "shareId">>): Promise<void>;
  countByIpSince(ipHash: string, since: Date): Promise<number>;
  /** Most recent finished-or-running audit for this domain since `since`, to avoid paying twice. */
  findRecentByDomain(domain: string, since: Date): Promise<AuditRecord | null>;
}
