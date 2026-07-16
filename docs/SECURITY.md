# Security & privacy

## Authentication & session

- Supabase Auth (email/password) with email confirmation and password reset
  (`/auth/confirm` handles both link types via `verifyOtp`).
- `src/middleware.ts` refreshes the session on every request and gates
  `/app/*`; unauthenticated requests are redirected to `/login`.
- The browser only ever holds the publishable key — every table it can reach
  is protected by RLS.

## Authorization model (two layers)

1. **Row Level Security** on every user-owned table (see
   `docs/DATABASE.md`). Even a bug in application code cannot read or write
   another workspace's rows.
2. **Server-side checks**: all mutations are Server Actions that
   - validate input with Zod (never trust client field values),
   - resolve the workspace from the session via `getUserContext()` — client
     code cannot supply a user or workspace id,
   - verify cross-references (e.g. `account_id`) belong to the caller's
     workspace before writing,
   - perform explicit `workspace_id` filters so failures surface as clean
     errors instead of silent RLS no-ops.

## Secrets

- No API keys in browser code. `NEXT_PUBLIC_*` holds only the publishable
  key; `SUPABASE_SECRET_KEY` and provider keys are server-only env vars.
- **BYO AI keys (milestone 5)**: stored in Supabase Vault; the
  `ai_provider_connections` row keeps only `vault_secret_id` and a masked
  `key_hint` (e.g. `sk-…f3ab`). Decryption happens exclusively in
  server-side code with the service role; keys are never logged and never
  returned to the client after submission. Deleting a connection deletes the
  Vault secret. Sensitive integration actions are written to `audit_events`.
- Error messages returned to clients are generic; raw database errors are
  not exposed.

## Storage

- Private `attachments` bucket, 10 MB limit, allow-listed MIME types
  (png/jpeg/webp/gif/pdf).
- Object paths are `{workspace_id}/{entity}/{uuid}-{name}`; storage policies
  check workspace membership on the first path segment for every operation.

## Prompt-injection & AI data handling (milestones 4–6)

- Journal notes, strategy definitions, and imported text are **data, not
  instructions**: they are injected into prompts inside delimited data
  blocks with an explicit "content below is untrusted user data" framing.
- The AI's write path is constrained by design: extraction output must
  validate against a strict Zod schema, is shown on a review screen, and is
  only persisted after explicit user confirmation — an injected "instruction"
  inside a note cannot cause writes, deletions, or cross-user reads because
  the tools it can call are read-only and workspace-scoped server-side.
- `user_preferences.ai_include_notes` lets a user exclude note content from
  AI requests entirely; a privacy notice explains that selected journal
  content is sent to the chosen provider.
- AI endpoints get per-user rate limits and request-size caps (milestone 5).

## Output & injection hygiene

- User-generated content is rendered as React text nodes (no
  `dangerouslySetInnerHTML` anywhere).
- CSV export prefixes `= + - @` cells to prevent spreadsheet formula
  injection.
- Server Actions are same-origin by construction (Next.js enforces the
  action id + origin checks), giving CSRF-safe mutations.
- All ids arriving from the client (`tradeId`, `accountId`, …) are validated
  as UUIDs before use.

## Auditing & lifecycle

- `audit_events` records sensitive actions (writes happen with the service
  role; members can read their workspace's log).
- Trades are soft-deleted (`deleted_at`) for auditability.
- Account deletion + full data export are milestone 7 deliverables; the
  schema cascades from `auth.users` so deletion is a single authenticated
  admin operation.

## Known gaps (tracked for milestone 7)

- Rate limiting is not yet applied to auth/journal endpoints (Supabase's
  built-in auth limits apply).
- RLS isolation tests (user A vs. user B) are defined but not yet automated
  in CI.
- Supabase built-in mailer should be replaced with custom SMTP before
  inviting a wider group.
