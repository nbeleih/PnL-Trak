# PnL Trak

A mobile-first trading journal with an AI analyst, built on Next.js (App
Router) and Supabase.

Traders log trades manually or by describing them in plain English; an AI
assistant that knows their setups, acronyms, and rules answers questions like
*“what's my most profitable setup?”* with deterministic statistics and links
to the supporting trades.

## Status

| Milestone | Scope | Status |
| --- | --- | --- |
| 1 · Foundation | Auth, profiles, preferences, private workspace, RLS, mobile shell | ✅ Built |
| 2 · Core journal | Accounts, manual trade CRUD, daily journal, calculations | ✅ Built |
| 3 · Calendar & dashboard | Month calendar, weekend toggle, dashboard metrics, filters | ✅ Built (month view; week/year views pending) |
| 4 · Knowledge base | Strategies, setups, acronyms, rules, embeddings | ✅ Built (embeddings activate when an OpenAI key is configured) |
| 5 · AI analyst | Provider abstraction, BYO keys, grounded chat with cited trades | ✅ Built |
| 6 · NL import | Multi-trade extraction with review-before-save | ✅ Built |
| 7 · Production readiness | RLS isolation tests, export, account deletion, error boundaries, E2E scaffolding | ✅ Built |

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui
- Supabase: Postgres 17, Auth, Storage, Row Level Security, pgvector
- Zod for all server-side input validation
- Vercel AI SDK with OpenAI + Anthropic adapters (milestones 5–6)
- date-fns + @date-fns/tz for timezone-correct trade dates
- Vitest for unit tests

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable (anon) key — safe for the browser; RLS enforces access |
| `APP_ENCRYPTION_KEY` | Server-only 32-byte base64 key (openssl rand -base64 32) encrypting stored BYO AI keys |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | Optional application-managed AI providers; users can bring their own keys instead. The OpenAI key also powers knowledge-base embeddings |

### Supabase setup

Migrations live in `supabase/migrations/` and have been applied to the
project `qdxbylfvsclfoqhubmov` (PnL Trak). To reproduce on a fresh project:

1. Create a Supabase project.
2. Run each file in `supabase/migrations/` in order (SQL editor or
   `supabase db push` with the CLI).
3. Copy the project URL and publishable key into `.env.local`.

Signup provisioning is automatic: a database trigger creates the profile,
preferences, private workspace, and membership for every new auth user.

### Tests

```bash
npm test          # 48 unit tests (analytics, chunking, crypto, import)
npm run test:rls  # RLS isolation: proves user B cannot touch user A's data
npm run test:e2e  # Playwright (first: npx playwright install chromium)
```

### Seed data

```bash
node scripts/seed.mjs you@example.com
```

Requires `SUPABASE_SECRET_KEY` in `.env.local`. Seeds ~3 weeks of demo
trades, journals, setups, and knowledge entries for the given (existing)
user. Never run against real journal data you care about.

## Deployment

The app is a standard Next.js app — deploy to Vercel (or any Node host):

1. Set the environment variables above in the hosting provider.
2. `npm run build` / framework preset "Next.js".
3. In Supabase Auth settings, add the production URL to the allowed
   redirect URLs (email confirmation + password reset links).

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — system design, AI plans, route map
- [docs/DATABASE.md](docs/DATABASE.md) — schema and RLS strategy
- [docs/SECURITY.md](docs/SECURITY.md) — authz model, key handling, prompt-injection defenses
- [docs/ANALYTICS.md](docs/ANALYTICS.md) — metric definitions and inclusion rules

## Known limitations (current slice)

- Calendar has month view only (week/year pending).
- Attachments/screenshots UI not wired yet (storage bucket + policies exist).
- Knowledge embeddings need `OPENAI_API_KEY` (or a milestone-5 BYO key);
  without one, entries save normally and semantic indexing is skipped.
- The AI chat rate limiter is in-memory (fine for one instance; use a
  durable store when scaling out).
- Error monitoring is hook-ready (error boundaries log to console); wire
  Sentry or similar for production — see docs/DEPLOYMENT.md.
- Email confirmation uses Supabase's built-in mailer (rate-limited); set up
  custom SMTP before inviting a group.
- No account deletion / data export UI yet (milestone 7).

PnL Trak analyzes your own historical journal. It is not financial advice.
