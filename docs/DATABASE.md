# Database

Postgres 17 on Supabase, project ref `qdxbylfvsclfoqhubmov`. Migrations in
`supabase/migrations/`, applied in order:

| Migration | Contents |
| --- | --- |
| `0001_identity_and_workspaces` | extensions (pgcrypto, vector, pg_trgm), enums, profiles, user_preferences, workspaces, workspace_members, RLS helpers, signup trigger |
| `0002_trading_core` | trading_accounts, strategies, trade_setups, tags, trades, links, attachments, daily_journals, trade_rules (+ evaluations), RLS |
| `0003_knowledge_and_ai` | knowledge_entries (+ versions), knowledge_chunks (pgvector), ai_provider_connections, ai_conversations/messages, ai_analysis_runs/sources, natural_language_imports (+ records), audit_events, RLS |
| `0004_storage_attachments` | private `attachments` bucket (10 MB, images+pdf) with workspace-scoped storage policies |
| `0005_harden_functions` | revokes PUBLIC/anon EXECUTE on SECURITY DEFINER helpers |

## Entity relationships (core)

```
auth.users ─1:1─ profiles
          ─1:1─ user_preferences
          ─1:N─ workspaces (owner) ─1:N─ workspace_members ─N:1─ auth.users

workspaces ─1:N─ trading_accounts
           ─1:N─ strategies ─1:N─ trade_setups
           ─1:N─ tags
           ─1:N─ trades ─N:M─ trade_setups (trade_setup_links, is_primary)
                        ─N:M─ tags        (trade_tag_links)
                        ─1:N─ trade_attachments
                        ─N:M─ trade_rules (trade_rule_evaluations)
           ─1:N─ daily_journals (unique per workspace+date) ─1:N─ attachments
           ─1:N─ knowledge_entries ─1:N─ knowledge_entry_versions
           ─1:N─ knowledge_chunks (embedding vector(1536))
           ─1:N─ ai_provider_connections (key in Vault, hint only here)
           ─1:N─ ai_conversations ─1:N─ ai_messages
           ─1:N─ ai_analysis_runs ─1:N─ ai_analysis_sources
           ─1:N─ natural_language_imports ─1:N─ natural_language_import_records
           ─1:N─ audit_events
```

## Trade data rules

- `trade_date` (date, required) is the journal-day anchor; entry/exit
  timestamps are optional and stored as timestamptz.
- Sign convention: `net_pnl > 0` profit, `< 0` loss, `= 0` breakeven. The
  UI's "profit of / loss of" selector normalizes signs before saving.
- The manually entered amount is **net**; when fees are provided,
  `gross_pnl = net_pnl + fees` is stored alongside.
- `r_multiple` is stored only when `risk_amount > 0` (`net_pnl / risk`).
- Outcome/P&L conflicts (stop-loss with positive P&L, take-profit negative,
  breakeven non-zero) warn and require explicit confirmation, then save.
- Deletes are soft (`deleted_at`); every query filters `is null`.
- Imported trades keep `import_source` and `import_id`.
- Currency defaults from `user_preferences.default_currency` at save time.

## RLS strategy

Every user-owned table has RLS **enabled** with the same shape:

- `select` → `is_workspace_member(workspace_id)`
- `insert/update/delete` → `is_workspace_editor(workspace_id)` (roles
  owner/admin/member; viewer is read-only for future sharing)

The helpers are `SECURITY DEFINER` (to avoid recursive RLS on
`workspace_members`), `EXECUTE` revoked from `PUBLIC`/`anon`, granted to
`authenticated` (required because policy expressions run as the querying
role). They leak nothing: each answers only whether the *caller* belongs to
a given workspace id.

Exceptions to the shared shape:

- `profiles` / `user_preferences`: keyed and policied on `auth.uid()` directly.
- `workspace_members`: users can read only their own membership rows.
- `ai_provider_connections`: scoped to `created_by` — keys are personal even
  in a future shared workspace.
- `audit_events`: members read; writes happen with the service role only.
- Link tables (`trade_setup_links`, `trade_tag_links`,
  `trade_rule_evaluations`): access derived from the parent trade.
- `storage.objects` (`attachments` bucket): first path folder must be a
  workspace the caller belongs to (`{workspace_id}/{entity}/{file}`).

Cross-table consistency (e.g. a trade's `account_id` pointing into another
workspace) is enforced in server actions, which verify referenced rows
belong to the caller's workspace before writing.

## Indexing

- Ownership + hot filters: `(workspace_id, trade_date desc)`,
  `(workspace_id, symbol)`, `(workspace_id, outcome)`, account, strategy,
  `created_at desc`, partial index on `import_id`.
- Full-text: GIN `to_tsvector('english', …)` on trade notes, daily journal
  text, and knowledge entries.
- Vector: HNSW cosine index on `knowledge_chunks.embedding`
  (1536 dims = OpenAI `text-embedding-3-small`; documented default, swap by
  re-creating the column if a different embedding model is chosen).

## Regenerating TypeScript types

`src/lib/database.types.ts` is generated from the live schema (Supabase MCP
`generate_typescript_types` or `supabase gen types typescript`). Regenerate
after every migration.
