# Architecture

## Overview

PnL Trak is a multi-user trading journal where every user has a private
workspace. The design goal: conventional journal UX on mobile, plus an AI
layer that (a) imports trades from natural language with review-before-save
and (b) answers analytical questions using deterministic server-side
calculations, citing the underlying records.

```
Browser (Next.js RSC + client components)
   │  publishable key, RLS-scoped
   ▼
Next.js server (Server Actions / Route Handlers)
   │  session cookie → auth.uid() → workspace derived server-side
   ▼
Supabase Postgres (RLS on every user-owned table)
   ├─ Storage (attachments bucket, workspace-scoped policies)
   ├─ Vault (AI provider API keys, milestone 5)
   └─ pgvector (knowledge_chunks embeddings, milestone 4+)
```

### Key decisions

1. **Workspace abstraction now, sharing later.** Every user-owned row carries
   `workspace_id`. Today each user has exactly one private workspace (created
   by a signup trigger); coach/team access later means adding
   `workspace_members` rows and role checks — no schema rewrite.

2. **Authorization is server-side and layered.**
   - Layer 1: RLS policies via `is_workspace_member()` / `is_workspace_editor()`.
   - Layer 2: every server action resolves the workspace from the session
     (`getUserContext()`), never from client input, and filters mutations by
     `workspace_id` explicitly.

3. **Deterministic analytics.** All statistics come from
   `src/lib/analytics/metrics.ts` (unit-tested). The dashboard, calendar,
   and the future AI tools call the same functions, so the AI can never
   "calculate" different numbers than the UI.

4. **AI never writes directly.** The import flow extracts → validates with
   Zod → shows an editable review screen → inserts only confirmed records in
   a transaction, with an idempotency key per submission. AI analysis is
   read-only tools.

5. **Money is `numeric`.** All monetary columns are `numeric(14,2)`, prices
   `numeric(18,8)`. JS-side aggregation rounds half-away-from-zero.

## Route map

```
/                     landing (redirects to /app when signed in)
/login /signup /forgot-password /reset-password
/auth/confirm         email confirmation + recovery handler
/onboarding           display name, timezone, currency, week prefs, first account

/app                  → /app/dashboard
/app/dashboard        period metrics + recent trades
/app/calendar         month grid with daily P&L (weekend toggle honored)
/app/day/[date]       day details: trades + daily journal
/app/trades           list w/ filters, pagination, CSV export
/app/trades/new       quick + full entry (?mode=quick)
/app/trades/[id]      detail; /edit
/app/journal/[date]   daily journal editor (/app/journal/today redirects)
/app/accounts         trading accounts CRUD
/app/knowledge        knowledge base (milestone 4)
/app/import           NL bulk entry (milestone 6)
/app/ai               AI analyst chat (milestone 5)
/app/more             settings hub + sign out
/app/settings/preferences
```

Mobile navigation is a fixed bottom bar (Home / Calendar / **Add** / AI /
More) with safe-area padding; **Add** opens a sheet with Quick trade, Full
trade, AI bulk entry, and Daily journal.

## AI layer (milestones 4–6 plan)

### Provider abstraction

`src/lib/ai/provider.ts` (to be added) exposes a narrow interface:

```ts
interface AiProvider {
  extractTrades(input: ExtractionRequest): Promise<ParsedTradeImport> // structured output
  chat(input: ChatRequest): Promise<StreamedAnswer>                   // tool calling
  embed(texts: string[]): Promise<number[][]>
}
```

Implemented over the Vercel AI SDK with `@ai-sdk/openai` and
`@ai-sdk/anthropic`. Model/provider selection per feature comes from
`ai_provider_connections` (BYO keys in Supabase Vault) with an
environment-variable fallback for development.

### Natural-language import

The extraction schema mirrors `ParsedTradeImport` from the product spec and
is validated with Zod before anything reaches the review UI. Original text is
stored in `natural_language_imports.source_text`; per-record parses in
`natural_language_import_records`. Confirmation inserts trades inside a
transaction (Postgres function) and stamps `import_id`/`import_source` on
each trade. `idempotency_key` (unique per workspace) prevents double-submit.

Ambiguities (e.g. "I took a loan" → probably "long") are returned as
warnings + field-level confidence and highlighted on the review screen —
never silently corrected. Relative dates resolve against the user's
timezone (`user_preferences.timezone`).

### AI analyst

Hybrid retrieval, no journal dumping:

1. Parse the question → date range, filters, metric intent.
2. Call read-only tools (`get_performance_summary`, `get_setup_performance`,
   `search_trade_notes`, `search_strategy_knowledge`, `compare_periods`, …)
   — each tool re-authorizes and filters by the session workspace.
3. Notes/knowledge retrieval combines structured filters + Postgres FTS +
   pgvector similarity (all ownership-filtered in SQL).
4. The model composes the answer from tool results only; every conclusion is
   persisted in `ai_analysis_runs` with `ai_analysis_sources` rows linking to
   the supporting trades/journals so the UI renders clickable evidence.

Journal content is treated as untrusted data: it is injected into prompts as
quoted data blocks, never as instructions, and responses are constrained to
the analysis domain (no financial advice, sample sizes always reported).

## Testing strategy

- **Unit** (in place): analytics metrics, P&L normalization, R-multiples,
  conflict detection — `npm test`.
- **Integration** (planned, milestone 7): RLS isolation (user A vs. user B),
  import transaction atomicity, tool authorization — run against a Supabase
  branch database.
- **E2E** (planned, milestone 7): Playwright — onboarding, trade entry,
  calendar navigation, import review flow, AI answer citations.
