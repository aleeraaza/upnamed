# Upnamed — Architecture, Coding Rules & Step-by-Step Build Guide

> **What this file is.** The single source of truth for building Upnamed, an AI search visibility product.
> Give it to any coding agent (Claude Code, Cursor, etc.) together with the task you want done.
> Agents: read sections 1–9 before writing code. Follow section 10 for the order of work.
>
> **Name:** Upnamed (chosen 1 Dec 2026). Web search found no existing product; trademark and domain checks are still to do. Keep the name in one place: the `APP_NAME` env var.
>
> **Design:** the approved screens are on the Claude Design canvas (landing page, free audit result, app overview, fix list, internal admin). Design tokens are copied into section 8.

---

## 1. Product in one page

**Promise:** "Find out what ChatGPT, Gemini, Perplexity, Claude and Google AI say when your customers ask for a business like yours, and get a ranked list of fixes."

**Customers (three segments, one engine):**

| Segment | How they buy | Plan | Price (draft) |
|---|---|---|---|
| Law firms (immigration, personal injury) | Free audit → call → monthly | Report / Done-for-you | $199 / $399 per month |
| Shopify brands | Shopify App Store, self-serve | Shopify | $49 per month (Shopify Billing) |
| Agencies (home services, local) | Free trial → self-serve | Agency (10 clients) | $299 per month |

**Core loop:**

1. **Questions.** Generate 30–40 buyer questions from the business's segment, city and services. The user can edit them.
2. **Scan.** Ask every question on every engine, several times, through official APIs with web search on.
3. **Parse.** Turn each answer into structured data: businesses named, position, sentiment, reason, cited URLs.
4. **Score.** Mention rate, visibility score, share of voice, average position, top cited sources.
5. **Fix.** Combine site audit + source gaps + content gaps into a ranked fix list, with drafts.
6. **Track.** Weekly rescans, change feed, alerts, monthly PDF/white-label report.

**Glossary (use these exact words in code):**

| Term | Meaning |
|---|---|
| `Org` | A paying account (a firm, a store, or an agency). Owns billing. |
| `Workspace` | One tracked business. An agency org has many; others have one. |
| `Question` | One buyer question tracked for a workspace ("best H-1B lawyer in Houston"). Never call it "prompt" in code (prompt = LLM prompt). |
| `Engine` | An AI answer source: `chatgpt`, `gemini`, `perplexity`, `claude`, `google_ai_overview`, `google_ai_mode`. |
| `Scan` | One full run of a workspace's questions across engines. |
| `Run` | One question × one engine × one attempt inside a scan. |
| `Answer` | The raw text + citations returned by a run. |
| `Mention` | A business named inside an answer (with position). |
| `Citation` | A URL an answer cited. |
| `Fix` | A recommended change with impact, effort, owner, steps and an optional draft. |
| `VerticalPack` | Config for one industry: question templates, key sources, schema types, fix rules. |

---

## 2. Tech stack

Use the latest stable version of each. Install packages with the package manager, never by pasting version numbers from memory.

| Layer | Choice | Notes |
|---|---|---|
| Language | TypeScript, `strict: true` everywhere | No `any`. `unknown` + zod at boundaries. |
| Monorepo | pnpm workspaces + Turborepo | One repo, shared types. |
| Web app + API | Next.js (App Router) on Vercel | Marketing site, free audit, dashboard, admin, API route handlers. |
| UI | Tailwind CSS + shadcn/ui, Recharts | Themed with section 8 tokens. |
| Database | Postgres on Neon (pooled connection) | |
| ORM / migrations | Drizzle ORM + drizzle-kit | SQL-first, typed. |
| Background jobs | Trigger.dev (v3+) | Scans, audits, reports, schedules, per-provider queues. |
| AI calls | Vercel AI SDK where the provider is supported; official SDK where a feature (web search tool) needs it | All behind the `Engine` interface (section 5). |
| Google AI Overviews / AI Mode | DataForSEO SERP API | No official Google API for these. |
| Site crawling | Firecrawl API + our own checks | robots.txt, schema, NAP, pages. |
| Auth | Better Auth (email magic link + Google) | Orgs, memberships, roles. |
| Payments (web) | Paddle (merchant of record) | Stripe doesn't onboard Pakistan-based businesses. Confirm Paddle payout terms first. |
| Payments (Shopify app) | Shopify Billing API | Required for App Store apps. |
| Email | Resend + React Email | Reports, alerts, magic links. |
| Bot protection | Cloudflare Turnstile | On the free audit form. |
| Errors / analytics | Sentry, PostHog | |
| Tests | Vitest (unit), Playwright (e2e) | Plus the parser eval set (section 9.4). |
| Lint / format | Biome (or ESLint + Prettier, pick one) | Runs in CI and pre-commit. |
| CI | GitHub Actions | typecheck, lint, test, build on every PR. |

**Why one TypeScript stack:** coding agents are most reliable in TS/Next.js, types catch agent mistakes, and frontend, API and jobs share the same domain code.

**Why Next.js is not enough on its own:** scans take minutes and make hundreds of external calls. They run in Trigger.dev workers, never inside a request handler.

---

## 3. Repository layout

```
Upnamed/
├─ apps/
│  ├─ web/                    # Next.js: marketing, free audit, app, admin, API
│  │  ├─ app/
│  │  │  ├─ (marketing)/      # /, /law-firms, /shopify, /agencies, /pricing, /blog
│  │  │  ├─ audit/            # free audit form + /audit/[shareId] result page
│  │  │  ├─ (app)/app/[workspaceId]/   # overview, questions, answers, competitors, sources, fixes, reports, settings
│  │  │  ├─ admin/            # internal admin (staff only)
│  │  │  └─ api/              # route handlers: webhooks, public API, trigger callbacks
│  │  ├─ components/          # app-specific components (compose packages/ui)
│  │  ├─ lib/                 # server-only helpers: auth, session, tenant scoping
│  │  └─ env.ts               # zod-validated env
│  └─ shopify/                # Shopify app (Shopify CLI template). Thin: auth, billing, embeds our UI/API. Phase 8.
├─ packages/
│  ├─ core/                   # PURE domain logic. No I/O. Scoring, fix ranking, question generation, matching.
│  ├─ engines/                # Engine interface + one adapter per provider + fake engine
│  ├─ parser/                 # Answer → structured mentions/citations (LLM extraction + fuzzy matching)
│  ├─ verticals/              # VerticalPack configs: law, shopify, home-services
│  ├─ db/                     # Drizzle schema, migrations, typed queries, tenant-scoped repo helpers
│  ├─ jobs/                   # Trigger.dev tasks (runScan, runAudit, siteAudit, weeklySchedule, sendReport)
│  ├─ ui/                     # shadcn components themed with Upnamed tokens
│  ├─ emails/                 # React Email templates
│  └─ config/                 # shared tsconfig, biome config
├─ docs/
│  ├─ BUILD_GUIDE.md          # this file
│  └─ adr/                    # one short file per architecture decision
├─ CLAUDE.md                  # short rules for agents (copy section 7 into it)
├─ turbo.json  pnpm-workspace.yaml  package.json
└─ .github/workflows/ci.yml
```

**Dependency rule (enforce with lint):**

```
apps/*  →  packages/jobs, db, ui, emails, core, verticals
jobs    →  engines, parser, core, db, verticals
engines →  core (types only)
parser  →  core
core    →  nothing (pure TS, zod)
```

`packages/core` must never import a database, HTTP client or SDK. This keeps the most important logic testable in milliseconds.

---

## 4. System architecture

```mermaid
flowchart LR
  U[Visitor / customer] --> W[Next.js on Vercel]
  W -->|read/write| DB[(Postgres - Neon)]
  W -->|trigger task| TQ[Trigger.dev]
  TQ --> J1[runScan]
  TQ --> J2[siteAudit]
  TQ --> J3[weeklySchedule]
  TQ --> J4[sendReport]
  J1 --> Q1{{per-provider queues}}
  Q1 --> E1[OpenAI]
  Q1 --> E2[Gemini / Vertex]
  Q1 --> E3[Perplexity]
  Q1 --> E4[Anthropic]
  Q1 --> E5[DataForSEO]
  J1 --> P[Parser - cheap LLM]
  J2 --> FC[Firecrawl]
  J1 --> DB
  J2 --> DB
  J4 --> RS[Resend]
  W --> PD[Paddle webhooks]
  SH[Shopify app] --> W
```

### 4.1 Free audit flow

1. Visitor submits business name/website + city + segment. Turnstile token verified server-side.
2. Rate limit: 3 audits per IP per day, 1 per domain per 24 h (return the cached result).
3. Create `audit` row (status `queued`) and trigger `runAudit` with a **hard budget** (5 questions × 2 cheap engines × 2 runs).
4. Page polls `/api/audits/[id]` (or uses Trigger.dev realtime) and shows progress.
5. Result page `/audit/[shareId]` is public and shareable (no personal data on it).
6. Email gate unlocks the full report; email stored with consent flag; lead appears in admin.

### 4.2 Scan flow (paid)

1. `weeklySchedule` (cron) enqueues `runScan` for each active workspace, spread across the week.
2. `runScan` expands questions × engines × attempts into runs.
3. **Shared cache:** before calling an engine, look up `answer_cache` by `hash(engine, normalized question, locale, iso_week)`. Two workspaces tracking the same question in the same city that week share one call.
4. Each run goes to its provider's queue (concurrency limit + retry with backoff on 429/5xx).
5. Answers are parsed in batches (cheap model, batch API where available).
6. Mentions are matched to the workspace's business + competitors (fuzzy matching, section 5.3).
7. `computeScanMetrics` (pure, in `core`) writes a `scan_metrics` snapshot.
8. `generateFixes` merges site audit, source gaps and content gaps; dedupes against existing open fixes.
9. Change feed: diff with previous scan → `events` rows → email alert if something important changed.

### 4.3 Billing flow

- Web: Paddle checkout → webhook (verify signature) → upsert `subscriptions` → set `orgs.plan` and limits.
- Shopify: Shopify Billing API → webhook (verify HMAC) → same `subscriptions` table with `source = 'shopify'`.
- **Access is decided only by `subscriptions` + plan limits**, never by checking the provider at request time.

---

## 5. Domain design

### 5.1 Engine interface (packages/engines)

```ts
export type EngineId =
  | "chatgpt" | "gemini" | "perplexity" | "claude"
  | "google_ai_overview" | "google_ai_mode";

export interface EngineRequest {
  question: string;
  locale: { country: string; region?: string; city?: string; language: string };
  attempt: number;           // 1..n, for variance
}

export interface EngineAnswer {
  engine: EngineId;
  model: string;             // the exact model id used (from env)
  text: string;
  citations: { url: string; title?: string }[];
  usage: { inputTokens: number; outputTokens: number; searches: number };
  costUsd: number;           // computed from a price table in config, logged per run
  latencyMs: number;
  raw?: unknown;             // provider payload, stored compressed, deleted after 90 days
}

export interface Engine {
  id: EngineId;
  ask(req: EngineRequest, signal: AbortSignal): Promise<EngineAnswer>;
}
```

Rules:
- One adapter file per provider. Model names and prices come from env/config, never hard-coded.
- A `FakeEngine` returns fixtures from `packages/engines/fixtures/` for tests and local dev. Local dev uses fakes by default (`ENGINES_MODE=fake`).
- Adapters throw typed errors: `RateLimitedError`, `ProviderError`, `TimeoutError`, `BudgetExceededError`.
- Never scrape consumer chat apps. Official APIs (and licensed SERP data for Google) only.

### 5.2 Parser (packages/parser)

- Input: answer text + citations. Output (zod-validated):

```ts
const ParsedAnswer = z.object({
  businesses: z.array(z.object({
    name: z.string(),
    position: z.number().int().min(1),   // order of first appearance
    sentiment: z.enum(["positive", "neutral", "negative"]),
    reason: z.string().max(300).optional(),
    url: z.string().url().optional(),
  })),
  isRecommendationList: z.boolean(),
});
```

- Use a cheap model with structured output. Prompts live in `packages/parser/prompts/` with a version string saved on every parsed answer (`parser_version`).
- If parsing fails validation twice, store `parse_status = 'failed'` and continue; never crash a scan.

### 5.3 Matching

`matchBusiness(name, url, candidates)` in `core`:
1. Exact domain match on `url` → match.
2. Normalized name (lowercase, strip legal suffixes like "LLC", "PLLC", "Law Group", punctuation) → exact.
3. Jaro-Winkler ≥ 0.92 on normalized names → match; 0.85–0.92 → `needs_review` (shown to user once, their answer is remembered as an alias).

### 5.4 Metrics (pure functions in packages/core)

For a scan with questions Q and engines E, each (q, e) asked `n` times:

- **Mention rate** = runs where the business is named ÷ all runs.
- **Position weight**: #1 = 1.0, #2 = 0.8, #3 = 0.6, #4+ = 0.4, not named = 0.
- **Visibility score (0–100)** = 100 × mean over all runs of position weight.
- **Share of voice** = business mentions ÷ mentions of all tracked businesses (you + competitors).
- **Average position** = mean position over runs where named.
- **Top sources** = citation domains ranked by count, flagged `you_listed` / `competitors_listed`.

Every number shown in the UI must come from these functions. Unit-test each with hand-computed fixtures.

### 5.5 Fixes

```ts
type Fix = {
  kind: "listing" | "website" | "content" | "reviews";
  title: string;
  impact: 1 | 2 | 3;        // high = 3
  effortMinutes: number;
  owner: "you" | "developer" | "Upnamed";
  evidence: { questionIds: string[]; engines: EngineId[]; sourceDomain?: string };
  steps: string[];
  draft?: { format: "markdown" | "html" | "json-ld"; body: string };
  status: "open" | "done" | "dismissed";
};
```

- Rank by `impact * 100 / (effortMinutes + 15)`.
- Generators (each pure, each tested):
  - **Site audit:** AI crawlers blocked in robots.txt (`GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`), missing/invalid schema.org type from the vertical pack, missing name/address/phone, no page answering a tracked question, very thin pages.
  - **Source gaps:** a cited domain where ≥1 competitor is listed and the business isn't.
  - **Content gaps:** a question where competitors are named with a reason that points to a page the business lacks.
- Drafts are generated by an LLM with the vertical's compliance rules in the prompt (law: no "best", no guaranteed outcomes). Drafts are always labelled "review before publishing".

### 5.6 Vertical packs (packages/verticals)

```ts
export interface VerticalPack {
  id: "law" | "shopify" | "home_services";
  questionTemplates: { template: string; intent: "discovery" | "comparison" | "price" | "urgent" }[];
  // e.g. "best {service} lawyer in {city}", "{service} attorney near {neighborhood} who speaks {language}"
  keySources: string[];            // e.g. ["avvo.com", "justia.com", "martindale.com", "superlawyers.com"]
  schemaTypes: string[];           // e.g. ["LegalService", "Attorney"]
  fixRules: FixRuleId[];           // which generators apply
  complianceNotes: string[];       // injected into draft prompts
}
```

Adding an industry = adding a pack + a landing page. No engine/parser changes.

---

## 6. Data model (packages/db)

All tables have `id` (uuid v7), `created_at`, `updated_at`. Every tenant table has `org_id` and is only queried through the tenant-scoped helper (section 7.3).

| Table | Key columns |
|---|---|
| `users` | email, name, image, is_staff |
| `orgs` | name, kind (`business` \| `agency`), plan, plan_limits jsonb, white_label jsonb |
| `memberships` | org_id, user_id, role (`owner` \| `admin` \| `member` \| `client_viewer`) |
| `workspaces` | org_id, name, website, vertical_id, country, region, city, language, services text[] |
| `competitors` | workspace_id, name, website, aliases text[] |
| `questions` | workspace_id, text, intent, source (`generated` \| `user`), active |
| `scans` | workspace_id, kind (`weekly` \| `deep` \| `manual`), status, started_at, finished_at, cost_usd |
| `runs` | scan_id, question_id, engine, attempt, status, answer_id, error |
| `answers` | engine, model, question_hash, locale, iso_week, text, citations jsonb, usage jsonb, cost_usd, parser_version, parse_status |
| `answer_cache` | cache_key (unique), answer_id, expires_at |
| `mentions` | answer_id, workspace_id, entity (`self` \| competitor_id \| `unknown`), raw_name, position, sentiment, reason |
| `citations` | answer_id, url, domain |
| `scan_metrics` | scan_id, workspace_id, visibility_score, mention_rate, share_of_voice, avg_position, by_engine jsonb, by_question jsonb, top_sources jsonb |
| `site_audits` | workspace_id, status, findings jsonb, crawled_at |
| `fixes` | workspace_id, kind, title, impact, effort_minutes, owner, evidence jsonb, steps jsonb, draft jsonb, status, done_at |
| `events` | workspace_id, kind (`gained` \| `lost` \| `new_competitor` \| ...), payload jsonb |
| `audits` | share_id, input jsonb, status, result jsonb, email, consent_at, ip_hash |
| `subscriptions` | org_id, source (`paddle` \| `shopify`), external_id, plan, status, current_period_end |
| `cost_ledger` | provider, org_id nullable, workspace_id nullable, run_id nullable, usd, at |
| `audit_log` | actor_user_id, org_id, action, target, at |

Indexes: every foreign key; `answers(question_hash, engine, iso_week)`; `runs(scan_id, status)`; `mentions(workspace_id, entity)`.

Retention: `answers.raw` deleted after 90 days; free-audit emails without consent deleted after 30 days.

---

## 7. Coding rules (copy this section into CLAUDE.md / .cursor/rules)

### 7.1 General
- TypeScript strict. No `any`, no `@ts-ignore` without a comment explaining why.
- Validate every external input with zod: HTTP bodies, webhooks, env, LLM outputs, provider responses.
- Small files, one purpose each. Functions under ~50 lines. Prefer pure functions; put I/O at the edges.
- Domain logic goes in `packages/core`. If a function doesn't need I/O, it belongs there and has a unit test.
- Name things with the glossary words (section 1). No abbreviations except well-known ones (`id`, `url`).
- No magic numbers: limits, weights, prices, budgets live in `packages/core/config.ts` or env.
- Model names and provider prices come from env/config. Never hard-code a model id in code.

### 7.2 Next.js
- Server Components by default; `"use client"` only for interactive leaves.
- Mutations via Server Actions or route handlers that call a service function; never put business logic inside a component.
- Never call an AI provider from a request handler. Trigger a job instead.
- Every page under `/app/[workspaceId]` checks membership via `requireWorkspace(workspaceId)` before any query.
- `/admin` requires `users.is_staff = true`.

### 7.3 Data access & multi-tenancy
- All tenant queries go through `repo(orgId)` helpers that add `where org_id = ?`. Lint rule bans importing tables directly in `apps/`.
- Migrations only through drizzle-kit; never edit an applied migration.
- Money is stored as integer micro-dollars (`bigint`), shown as dollars in the UI.

### 7.4 Jobs
- Every job is idempotent (safe to retry) and takes only IDs as input.
- Every provider call goes through its queue with a concurrency limit and exponential backoff.
- Every job checks the org's monthly AI budget before spending; over budget → stop and alert.
- Log cost for every external call to `cost_ledger`.

### 7.5 Errors & logging
- Typed error classes; map them to HTTP responses in one place.
- Structured logs (JSON). Never log full answer text, emails or secrets at info level.
- Sentry for exceptions; include `org_id`, `workspace_id`, `scan_id` as tags, not personal data.

### 7.6 Security
- Secrets only in env (Vercel + Trigger.dev). `.env.example` lists every variable with a fake value.
- Verify every webhook signature (Paddle, Shopify HMAC, Trigger.dev).
- Turnstile + rate limiting on public endpoints (free audit, auth).
- Public share pages contain no emails or personal data.
- Copy rules: always say "AI search visibility"; never claim affiliation with OpenAI, Google, Anthropic or Perplexity; never promise rankings.

### 7.7 Testing
- `packages/core`: 100% of metrics, ranking and matching functions have unit tests with hand-computed expected values.
- Engines: contract tests run against `FakeEngine`; live smoke tests behind `RUN_LIVE_TESTS=1` with a $1 budget.
- Parser: eval set (9.4) must stay ≥ 95% name-match F1; CI fails below.
- Playwright: free audit happy path, sign in, create workspace, view overview, mark fix done, checkout (Paddle sandbox).

### 7.8 Definition of done (every task)
`pnpm typecheck && pnpm lint && pnpm test` pass, new logic has tests, no new `any`, env vars added to `.env.example`, docs updated if behaviour changed.

---

## 8. Design system (from the approved canvas)

**Look:** editorial / data-journalism. Cool paper background, near-black ink, one electric-blue action colour, a marker-yellow highlight used sparingly. Big confident grotesque headings, monospace for data labels.

```ts
// packages/ui/tokens.ts
export const colors = {
  paper:   "#F5F6F3", // page background
  paper2:  "#E9EBE5", // alternate section background
  card:    "#FFFFFF",
  ink:     "#0C0F14", // text, dark sections, sidebar
  ink2:    "#151A22", // dark cards
  text2:   "#3A414D", // body secondary
  muted:   "#4A5260", // captions (passes 4.5:1 on paper)
  line:    "#D9DCD6", // borders
  line2:   "#ECEEE9", // inner dividers
  action:  "#2B3FE0", // primary buttons, links, "you" in charts
  marker:  "#F2E14C", // highlight, HIGH badges on ink
  up:      "#8FA0FF", // positive on dark
  down:    "#FF9F5A", // negative on dark
  downInk: "#B4480C", // negative on light
};
export const fonts = {
  display: "'Bricolage Grotesque', ui-sans-serif, system-ui, sans-serif", // 700–800, tracking -0.03em
  body:    "Inter, ui-sans-serif, system-ui, sans-serif",
  mono:    "'JetBrains Mono', ui-monospace, monospace",                    // labels, numbers in tables
};
export const radius = { sm: 6, md: 10, lg: 16, xl: 20, pill: 999 };
```

Rules:
- One primary (blue) button per screen. Secondary = outlined ink.
- Positive/negative never by red/green alone: blue vs orange, plus a word ("GAINED", "LOST").
- Charts: "you" is always blue; competitors ink/grey.
- Minimum touch target 44 px. Text contrast ≥ 4.5:1.
- Use `next/font` to load the three fonts; map tokens into `tailwind.config` and shadcn CSS variables.

---

## 9. Costs, limits and quality

### 9.1 Cost model (verify live prices before launch)
Approximate cost per run (one question, one engine, one attempt):

| Engine | ~USD per run |
|---|---|
| ChatGPT (OpenAI web search) | 0.015–0.02 |
| Gemini (grounding) | 0.015–0.03 (5,000 free/month) |
| Perplexity Sonar (low context) | ~0.007 |
| Claude (web search, small model) | ~0.012 |
| Google AI Overview / AI Mode (DataForSEO) | 0.001–0.004 |
| Parsing (small model) | ~0.0003 |

- **Weekly scan:** 30 questions × 6 engines × 1 attempt.
- **Monthly deep scan:** 40 × 6 × 3.
- **Free audit:** 5 questions × 2 cheapest engines × 2 attempts, hard cap $0.10.

### 9.2 Budgets & limits (config)
- Per-org monthly AI budget = 20% of plan price (alert at 70%, stop at 100%).
- Global daily budget per provider; admin alert at 80%.
- Gemini developer API caps grounding at ~1,500 requests/day per project → move to Vertex AI before ~50 customers.

### 9.3 Honesty in measurement
Show on every report: engines, models, locale and date used; "AI answers vary between runs"; answers come from official APIs, which can differ from the consumer apps.

### 9.4 Parser eval set
`packages/parser/eval/`: 100+ real answers (anonymised) with hand-labelled businesses and positions. `pnpm eval:parser` prints precision/recall/F1. Run on every parser prompt or model change.

---

## 10. Step-by-step build plan

Each step: **goal → tasks → done when**. Do them in order. One step = one or more small PRs. Give an agent one step at a time with the prompt template in section 11.

### Phase 0 — Foundation (days 1–3)
1. Create monorepo: pnpm, Turborepo, `apps/web` (Next.js), `packages/{core,engines,parser,verticals,db,jobs,ui,emails,config}`.
2. TS strict config, Biome, Vitest, GitHub Actions CI (typecheck, lint, test, build).
3. `env.ts` with zod; `.env.example`.
4. Neon database, Drizzle setup, first migration with `users`, `orgs`, `memberships`, `workspaces`.
5. Tailwind + shadcn with tokens (section 8); fonts via `next/font`.
6. `CLAUDE.md` = section 7 of this file.
- **Done when:** `pnpm dev` shows a themed placeholder page; CI green.

### Phase 1 — Engine core, no UI (week 1)
1. `packages/core`: types, config, metrics functions + tests (5.4), fix ranking + tests, matching + tests.
2. `packages/engines`: interface, `FakeEngine` + fixtures, adapters for OpenAI, Perplexity, Gemini, Anthropic, DataForSEO. Price table in config; cost computed per call.
3. `packages/parser`: zod schema, extraction prompt (versioned), eval set with ≥30 labelled answers to start.
4. CLI script `pnpm scan:local --question "..." --city "Houston" --engines all` printing parsed results and cost.
- **Done when:** the CLI runs one real question on all engines for < $0.20 and prints mentions + citations; all unit tests pass.

### Phase 2 — Jobs & scans (week 2)
1. Schema: `competitors`, `questions`, `scans`, `runs`, `answers`, `answer_cache`, `mentions`, `citations`, `scan_metrics`, `cost_ledger`.
2. Trigger.dev project; tasks `runScan` (fan-out runs → provider queues → parse → match → metrics), `computeMetrics`.
3. Per-provider queues with concurrency limits, retries, budget checks; shared answer cache.
4. Vertical packs: `law` first; question generator from templates + LLM expansion.
- **Done when:** a seeded workspace completes a scan end-to-end in staging, metrics row written, cost logged, a re-run within the same week hits the cache.

### Phase 3 — Free audit (week 3) — ship this first to start getting leads
1. Marketing layout + landing page (`/`, `/law-firms`) from the canvas.
2. Audit form (Turnstile, rate limit) → `audits` row → `runAudit` job with hard budget.
3. Progress UI + public result page `/audit/[shareId]` matching the canvas.
4. Email gate → Resend PDF/HTML report → lead in DB with consent.
5. OG image for share links.
- **Done when:** a stranger can run an audit in < 90 s, share the link, and receive the email; cost per audit < $0.10.

### Phase 4 — Accounts & dashboard (weeks 4–5)
1. Better Auth (magic link + Google), orgs, memberships, roles, `requireWorkspace`.
2. Onboarding: business details → competitor suggestions → question review → first scan.
3. App shell (sidebar, client switcher) + Overview, Questions, Answers (with full text + citations), Competitors, Sources.
4. Weekly schedule job + change feed (`events`) + alert email.
- **Done when:** a new user signs up, onboards a workspace, sees real data after the first scan, and gets the weekly email.

### Phase 5 — Fixes & site audit (week 6)
1. `siteAudit` job (Firecrawl + robots.txt + schema + NAP checks).
2. Fix generators (site, source gap, content gap) + ranking + dedupe.
3. Fix list + detail screens (canvas), mark done/dismiss/assign, drafts with compliance notes.
- **Done when:** each seeded test site produces the expected fixes (snapshot tests) and drafts respect the law pack rules.

### Phase 6 — Billing (week 7)
1. Paddle products for Report, Done-for-you, Agency; checkout; webhook → `subscriptions`.
2. Plan limits enforced (questions, engines, workspaces, scans).
3. Billing settings page, invoices link, cancel flow.
- **Done when:** Paddle sandbox purchase upgrades the org; cancel downgrades at period end; limits enforced.

### Phase 7 — Agency features (week 8)
1. Multiple workspaces per org, client switcher, `client_viewer` role.
2. White-label: logo, colours, custom domain for reports (Vercel domains API), branded PDF.
3. Prospect audit: agency runs a free-style audit under its own brand.
- **Done when:** an agency adds 3 clients, invites a client viewer, and sends a branded report from its own domain.

### Phase 8 — Shopify app (weeks 9–10)
1. `apps/shopify` from the Shopify CLI template; OAuth; session storage.
2. Read products → product-level questions ("best {product type} for {use}") via the `shopify` vertical pack.
3. Shopify Billing; embedded pages reuse `packages/ui`; data via the main API.
4. App Store listing assets, privacy policy, GDPR webhooks (`customers/data_request`, `customers/redact`, `shop/redact`).
- **Done when:** the app installs on a dev store, bills in test mode, runs a scan, and passes Shopify's review checklist.

### Phase 9 — Internal admin (can start any time after Phase 4)
Health (MRR, accounts, spend, margin, audit conversion), providers table, job queue, accounts by margin, question-pack editor, free-audit leads — as on the canvas.

### Phase 10 — Launch checklist
- [ ] Name, domain, trademark check done; `APP_NAME` set.
- [ ] Live prices re-checked; budgets configured; Vertex AI quota if needed.
- [ ] Privacy policy, terms, cookie banner (necessary-only by default), DPA for agencies.
- [ ] "Not affiliated with…" footer on every page and report.
- [ ] Sentry + PostHog + uptime check; backups (Neon PITR) on.
- [ ] Parser eval ≥ 95% F1 on ≥ 100 answers.
- [ ] 20 real free audits reviewed by hand for sanity.

### Later (only after paying customers ask)
GoHighLevel marketplace app, Gulf/Arabic pack, public API, Slack alerts, more engines (Copilot, Grok).

---

## 11. Working with a coding agent

**Prompt template for each task:**

```
Read docs/BUILD_GUIDE.md sections 1–9 and CLAUDE.md.
Task: Phase <N>, step <M>: <copy the step text>.
Constraints: follow section 7 rules; touch only the files this step needs; add tests.
Done when: <copy the "Done when" line> and `pnpm typecheck && pnpm lint && pnpm test` pass.
Before coding, list the files you will create or change and wait for my OK.
```

Tips:
- One step per conversation. Small PRs are reviewed faster and break less.
- Ask the agent to write the tests first for anything in `packages/core` or `packages/parser`.
- After each phase, update this file if a decision changed, and add an ADR in `docs/adr/`.
- Never let an agent paste API keys into code or commit `.env`.

---

## 12. Open decisions (resolve before or during Phase 0)

| Decision | Default | Owner |
|---|---|---|
| Domain + trademark for "Upnamed" | Check upnamed.com / getupnamed.com, USPTO + UK IPO classes 35 & 42 | You |
| Paddle vs Lemon Squeezy (payout to Pakistan) | Paddle, confirm payout | You |
| First segment to sell | Law firms (immigration, Texas/Florida/California) | You |
| Done-for-you work: you or contractor | You, first 10 clients | You |
| Gemini: AI Studio vs Vertex | AI Studio until ~50 customers | Agent flags when near cap |

