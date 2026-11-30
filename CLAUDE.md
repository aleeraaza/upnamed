# Upnamed — rules for coding agents

Upnamed shows businesses what ChatGPT, Gemini, Perplexity, Claude and Google AI say when customers
ask for a business like theirs, and gives a ranked fix list. Segments: law firms, Shopify brands,
agencies (home services). Full plan, architecture and build order: `docs/BUILD_GUIDE.md`.

## Layout

- `apps/web` — Next.js 16 (App Router): marketing, free audit, app, admin, API routes.
  Read `apps/web/AGENTS.md` first: this Next.js has breaking changes; check `node_modules/next/dist/docs/`.
- `packages/core` — pure domain logic (metrics, matching, robots, fixes, questions). No I/O.
- `packages/engines` — one adapter per AI engine behind `Engine`, plus `FakeEngine`.
- `packages/parser` — answer → structured businesses (Claude structured output, heuristic fallback).
- `packages/verticals` — industry packs (question templates, key sources, compliance notes).
- `packages/jobs` — scan orchestration (`runScan`), cache, `scan:local` CLI.
- `packages/db` — Drizzle schema + migrations (Neon Postgres).

## Commands

- `pnpm install`
- `pnpm typecheck && pnpm lint && pnpm test` — must pass before you finish.
- `pnpm scan:local -- --questions 5 --attempts 2` — free fake scan; add `--mode live` for real calls (needs `.env`).
- `pnpm --filter @upnamed/parser eval` — parser accuracy (F1 must stay ≥ 0.95).
- `pnpm --filter @upnamed/db db:generate` — new migration after a schema change. Never edit an applied migration.

## Rules

- TypeScript strict. No `any`, no non-null `!`. Validate external input with zod (HTTP, webhooks, env, LLM output, provider responses).
- Use the glossary words from BUILD_GUIDE §1: Org, Workspace, Question, Engine, Scan, Run, Answer, Mention, Citation, Fix, VerticalPack.
  "Question" is a buyer question; "prompt" means an LLM prompt.
- Logic that needs no I/O goes in `packages/core` with a unit test using hand-computed values.
- Never call an AI provider from a request handler: trigger a job. Every provider call goes through `runScan` (retries, budget, cache).
- Model names and prices come from env/config, never hard-coded in logic.
- Tenant data is read only through org-scoped helpers. Money is integer micro-dollars.
- Never log answer text, emails or secrets at info level. Never log URLs with query strings.
- Copy: say "AI search visibility". Never claim affiliation with OpenAI, Google, Anthropic or Perplexity. Never promise rankings.
- Law-firm content follows the compliance notes in `packages/verticals` (no "best", no guaranteed outcomes).
- Use official APIs only. Never scrape consumer chat apps.

## UI

- Follow the approved design (Claude Design canvas "Upnamed — site & dashboard design") and the tokens in BUILD_GUIDE §8.
- A major page that isn't on the canvas gets designed first in the same theme, then built.
- One primary (blue) button per screen; positive/negative never by colour alone; text contrast ≥ 4.5:1; targets ≥ 44px.
