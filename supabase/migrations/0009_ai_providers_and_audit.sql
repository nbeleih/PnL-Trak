-- ============================================================
-- 0009: Milestone 5 groundwork
--  - BYO provider keys move from Vault-id to app-level encryption
--    (AES-256-GCM with APP_ENCRYPTION_KEY, decrypted only in server
--    code; the sanctioned alternative in the product spec). The
--    encrypted blob is useless without the app key, and RLS already
--    limits rows to their creator.
--  - log_audit_event(): SECURITY DEFINER insert into audit_events so
--    sensitive integration actions are auditable without exposing
--    table-level insert to users.
--  - Generated tsvector column on trades.notes so the AI's
--    search_trade_notes tool can use supabase-js textSearch.
-- ============================================================

alter table public.ai_provider_connections
  drop column vault_secret_id,
  add column encrypted_key text not null default '';

create or replace function public.log_audit_event(
  p_action text,
  p_entity_type text default null,
  p_entity_id uuid default null,
  p_detail jsonb default '{}'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws uuid;
begin
  select m.workspace_id into ws
  from public.workspace_members m
  where m.user_id = (select auth.uid())
  order by m.created_at
  limit 1;

  if ws is null then
    raise exception 'not a workspace member';
  end if;

  insert into public.audit_events (workspace_id, user_id, action, entity_type, entity_id, detail)
  values (ws, (select auth.uid()), left(p_action, 100), p_entity_type, p_entity_id, p_detail);
end;
$$;

revoke execute on function public.log_audit_event(text, text, uuid, jsonb) from public, anon;
grant execute on function public.log_audit_event(text, text, uuid, jsonb) to authenticated;

drop index if exists public.trades_notes_fts_idx;

alter table public.trades
  add column notes_fts tsvector
  generated always as (to_tsvector('english', coalesce(notes, ''))) stored;

create index trades_notes_fts_idx on public.trades using gin (notes_fts);
