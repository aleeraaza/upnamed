import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Conventions: every tenant table carries `org_id` and is only read through the tenant-scoped
 * helpers in `repo.ts`. Money is integer micro-dollars (`*_micros`, 1 USD = 1,000,000).
 */
const id = () => uuid("id").primaryKey().defaultRandom();
const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
const micros = (name: string) => bigint(name, { mode: "number" }).notNull().default(0);

export const orgKind = pgEnum("org_kind", ["business", "agency"]);
export const memberRole = pgEnum("member_role", ["owner", "admin", "member", "client_viewer"]);
export const engineId = pgEnum("engine_id", [
  "chatgpt",
  "gemini",
  "perplexity",
  "claude",
  "google_ai_overview",
  "google_ai_mode",
]);
export const scanKind = pgEnum("scan_kind", ["weekly", "deep", "manual", "audit"]);
export const jobStatus = pgEnum("job_status", ["queued", "running", "done", "failed", "cancelled"]);
export const runStatus = pgEnum("run_status", [
  "queued",
  "ok",
  "cached",
  "failed",
  "skipped_budget",
]);
export const fixKind = pgEnum("fix_kind", ["listing", "website", "content", "reviews"]);
export const fixOwner = pgEnum("fix_owner", ["you", "developer", "upnamed"]);
export const fixStatus = pgEnum("fix_status", ["open", "done", "dismissed"]);
export const subscriptionSource = pgEnum("subscription_source", ["paddle", "shopify"]);

// ── Accounts ────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name"),
  image: text("image"),
  isStaff: boolean("is_staff").notNull().default(false),
  ...timestamps(),
});

export const orgs = pgTable("orgs", {
  id: id(),
  name: text("name").notNull(),
  kind: orgKind("kind").notNull().default("business"),
  plan: text("plan").notNull().default("free"),
  planLimits: jsonb("plan_limits").$type<PlanLimits>().notNull().default(sql`'{}'::jsonb`),
  whiteLabel: jsonb("white_label").$type<WhiteLabel | null>(),
  monthlyAiBudgetMicros: micros("monthly_ai_budget_micros"),
  ...timestamps(),
});

export const memberships = pgTable(
  "memberships",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull().default("member"),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("memberships_org_user").on(t.orgId, t.userId),
    index("memberships_user").on(t.userId),
  ],
);

// ── Workspaces (one tracked business) ───────────────────────────────────────

export const workspaces = pgTable(
  "workspaces",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    website: text("website"),
    aliases: text("aliases").array().notNull().default(sql`'{}'::text[]`),
    verticalId: text("vertical_id").notNull(),
    country: text("country").notNull().default("US"),
    region: text("region"),
    city: text("city"),
    language: text("language").notNull().default("en"),
    services: text("services").array().notNull().default(sql`'{}'::text[]`),
    engines: engineId("engines").array().notNull(),
    attemptsPerQuestion: integer("attempts_per_question").notNull().default(1),
    active: boolean("active").notNull().default(true),
    ...timestamps(),
  },
  (t) => [index("workspaces_org").on(t.orgId)],
);

export const competitors = pgTable(
  "competitors",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    website: text("website"),
    aliases: text("aliases").array().notNull().default(sql`'{}'::text[]`),
    ...timestamps(),
  },
  (t) => [index("competitors_workspace").on(t.workspaceId)],
);

export const questions = pgTable(
  "questions",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    intent: text("intent").notNull(),
    source: text("source").notNull().default("generated"),
    active: boolean("active").notNull().default(true),
    ...timestamps(),
  },
  (t) => [index("questions_workspace").on(t.workspaceId)],
);

// ── Scans ───────────────────────────────────────────────────────────────────

export const scans = pgTable(
  "scans",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    kind: scanKind("kind").notNull(),
    status: jobStatus("status").notNull().default("queued"),
    totalRuns: integer("total_runs").notNull().default(0),
    doneRuns: integer("done_runs").notNull().default(0),
    costMicros: micros("cost_micros"),
    error: text("error"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [index("scans_workspace_created").on(t.workspaceId, t.createdAt)],
);

/** Raw answers are shared across tenants through the cache key, so they carry no org. */
export const answers = pgTable(
  "answers",
  {
    id: id(),
    engine: engineId("engine").notNull(),
    model: text("model").notNull(),
    cacheKey: text("cache_key").notNull(),
    text: text("text").notNull(),
    citations: jsonb("citations")
      .$type<{ url: string; title?: string; domain?: string }[]>()
      .notNull(),
    usage: jsonb("usage")
      .$type<{ inputTokens: number; outputTokens: number; searches: number }>()
      .notNull(),
    costMicros: micros("cost_micros"),
    latencyMs: integer("latency_ms").notNull().default(0),
    /** Delete text after 90 days; keep the structured mentions. */
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex("answers_cache_key").on(t.cacheKey)],
);

export const runs = pgTable(
  "runs",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    scanId: uuid("scan_id")
      .notNull()
      .references(() => scans.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    engine: engineId("engine").notNull(),
    attempt: integer("attempt").notNull(),
    status: runStatus("status").notNull().default("queued"),
    answerId: uuid("answer_id").references(() => answers.id, { onDelete: "set null" }),
    parserVersion: text("parser_version"),
    parseMethod: text("parse_method"),
    costMicros: micros("cost_micros"),
    error: text("error"),
    ...timestamps(),
  },
  (t) => [index("runs_scan_status").on(t.scanId, t.status)],
);

export const mentions = pgTable(
  "mentions",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    runId: uuid("run_id")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    /** "self", "competitor:<uuid>" or "unknown". */
    entity: text("entity").notNull(),
    rawName: text("raw_name").notNull(),
    position: integer("position").notNull(),
    sentiment: text("sentiment").notNull(),
    reason: text("reason"),
    needsReview: boolean("needs_review").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    index("mentions_workspace_entity").on(t.workspaceId, t.entity),
    index("mentions_run").on(t.runId),
  ],
);

export const scanMetrics = pgTable("scan_metrics", {
  scanId: uuid("scan_id")
    .primaryKey()
    .references(() => scans.id, { onDelete: "cascade" }),
  orgId: uuid("org_id")
    .notNull()
    .references(() => orgs.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  visibilityScore: real("visibility_score").notNull(),
  mentionRate: real("mention_rate").notNull(),
  shareOfVoice: real("share_of_voice"),
  avgPosition: real("avg_position"),
  /** Full `ScanMetrics` from @upnamed/core, for detail views. */
  detail: jsonb("detail").notNull(),
  ...timestamps(),
});

// ── Fixes, audits, events ───────────────────────────────────────────────────

export const siteAudits = pgTable("site_audits", {
  id: id(),
  orgId: uuid("org_id")
    .notNull()
    .references(() => orgs.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  status: jobStatus("status").notNull().default("queued"),
  findings: jsonb("findings"),
  crawledAt: timestamp("crawled_at", { withTimezone: true }),
  ...timestamps(),
});

export const fixes = pgTable(
  "fixes",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    kind: fixKind("kind").notNull(),
    title: text("title").notNull(),
    impact: integer("impact").notNull(),
    effortMinutes: integer("effort_minutes").notNull(),
    owner: fixOwner("owner").notNull(),
    evidence: jsonb("evidence").notNull(),
    steps: jsonb("steps").$type<string[]>().notNull(),
    draft: jsonb("draft"),
    status: fixStatus("status").notNull().default("open"),
    doneAt: timestamp("done_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [uniqueIndex("fixes_workspace_key").on(t.workspaceId, t.key)],
);

export const events = pgTable(
  "events",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    payload: jsonb("payload").notNull(),
    ...timestamps(),
  },
  (t) => [index("events_workspace_created").on(t.workspaceId, t.createdAt)],
);

// ── Free audits (public, no account) ────────────────────────────────────────

export const audits = pgTable(
  "audits",
  {
    id: id(),
    shareId: text("share_id").notNull().unique(),
    input: jsonb("input").notNull(),
    status: jobStatus("status").notNull().default("queued"),
    result: jsonb("result"),
    email: text("email"),
    consentAt: timestamp("consent_at", { withTimezone: true }),
    ipHash: text("ip_hash").notNull(),
    domain: text("domain"),
    costMicros: micros("cost_micros"),
    ...timestamps(),
  },
  (t) => [
    index("audits_ip_created").on(t.ipHash, t.createdAt),
    index("audits_domain_created").on(t.domain, t.createdAt),
  ],
);

// ── Billing and cost ────────────────────────────────────────────────────────

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: id(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => orgs.id, { onDelete: "cascade" }),
    source: subscriptionSource("source").notNull(),
    externalId: text("external_id").notNull(),
    plan: text("plan").notNull(),
    status: text("status").notNull(),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [uniqueIndex("subscriptions_source_external").on(t.source, t.externalId)],
);

export const costLedger = pgTable(
  "cost_ledger",
  {
    id: id(),
    provider: text("provider").notNull(),
    orgId: uuid("org_id").references(() => orgs.id, { onDelete: "set null" }),
    workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "set null" }),
    runId: uuid("run_id").references(() => runs.id, { onDelete: "set null" }),
    auditId: uuid("audit_id").references(() => audits.id, { onDelete: "set null" }),
    costMicros: micros("cost_micros"),
    ...timestamps(),
  },
  (t) => [
    index("cost_ledger_org_created").on(t.orgId, t.createdAt),
    index("cost_ledger_provider_created").on(t.provider, t.createdAt),
  ],
);

export const auditLog = pgTable("audit_log", {
  id: id(),
  actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  orgId: uuid("org_id").references(() => orgs.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  target: text("target"),
  ...timestamps(),
});

// ── JSON shapes ─────────────────────────────────────────────────────────────

export interface PlanLimits {
  workspaces?: number;
  questionsPerWorkspace?: number;
  engines?: string[];
  weeklyScans?: boolean;
  deepScansPerMonth?: number;
}

export interface WhiteLabel {
  logoUrl?: string;
  brandColor?: string;
  reportDomain?: string;
}
