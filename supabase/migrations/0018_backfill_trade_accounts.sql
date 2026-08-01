-- ============================================================
-- 0018: Backfill account_id on trades written before 0017.
--
-- confirm_nl_import (0010) never set account_id and scripts/seed.mjs
-- doesn't either, so most trades were NULL — and `.eq("account_id", …)`
-- excludes NULLs, which is why filtering the calendar to an account
-- appeared to lose trades.
--
-- One rule for every workspace: each NULL trade joins its own workspace's
-- default account, resolved exactly the way defaultAccountId() does in
-- src/lib/trades/queries.ts — is_default first, else the oldest account.
-- The two must not drift.
--
-- Workspaces with no unarchived account match nothing and keep their NULLs;
-- the "Unassigned" option in the account filter makes those visible rather
-- than silently hidden.
--
-- Idempotent: re-running matches no rows, because none are NULL any more.
-- ============================================================

with defaults as (
  select distinct on (a.workspace_id)
         a.workspace_id,
         a.id as account_id
    from public.trading_accounts a
   where a.archived_at is null
   -- Deterministic even if a workspace ever ends up with two flagged
   -- defaults, so this does not rely on that (unenforced) invariant.
   order by a.workspace_id, a.is_default desc, a.created_at
)
update public.trades t
   set account_id = d.account_id
  from defaults d
 where t.workspace_id = d.workspace_id
   and t.account_id is null;
