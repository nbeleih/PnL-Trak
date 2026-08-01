-- ============================================================
-- 0017: confirm_nl_import records a trading account.
--
-- The 0010 INSERT column list omitted account_id entirely, so every
-- AI bulk-entry trade landed with account_id NULL — and because
-- `.eq("account_id", …)` never matches NULL, those trades vanished
-- from the calendar the moment any account filter was applied. The
-- review screen now picks one account for the batch and passes it here.
--
-- DROP rather than CREATE OR REPLACE: adding a defaulted third parameter
-- would create a second overload, and PostgREST calls RPCs by named
-- argument, so a two-argument call would then be ambiguous. Dropping also
-- discards the search_path that 0013 pinned via ALTER FUNCTION, so it is
-- restated inline here — the body is fully schema-qualified, which is why
-- the empty path is safe.
--
-- SECURITY INVOKER on purpose (unchanged): all inserts/updates run as the
-- calling user, so RLS policies still apply to every row touched. The
-- function additionally pins the import to the caller's workspace.
-- ============================================================

-- `if exists` + `or replace` so replaying this file is a no-op rather than an
-- error: on a fresh database the 2-arg function from 0010 is here and gets
-- dropped; on a database where this migration already ran, it isn't, and the
-- 3-arg definition below is simply rewritten in place.
drop function if exists public.confirm_nl_import(uuid, jsonb);

create or replace function public.confirm_nl_import(
  p_import_id uuid,
  p_records jsonb, -- [{ "recordId": uuid, "trade": { ...validated fields } }]
  p_account_id uuid default null -- batch-level; null means deliberately unassigned
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_import record;
  v_item jsonb;
  v_trade jsonb;
  v_record_id uuid;
  v_trade_id uuid;
  v_setup_id uuid;
  v_setup_name text;
  v_trade_ids uuid[] := '{}';
  v_confirmed integer := 0;
  v_rejected integer := 0;
begin
  select id, workspace_id, status
    into v_import
    from public.natural_language_imports
   where id = p_import_id
   for update;

  if v_import.id is null then
    raise exception 'import not found';
  end if;
  if not public.is_workspace_editor(v_import.workspace_id) then
    raise exception 'not authorized';
  end if;
  if v_import.status in ('confirmed', 'partially_confirmed') then
    raise exception 'import already confirmed';
  end if;
  if jsonb_typeof(p_records) is distinct from 'array'
     or jsonb_array_length(p_records) = 0
     or jsonb_array_length(p_records) > 50 then
    raise exception 'invalid records payload';
  end if;

  -- The account must belong to THIS import's workspace, not merely to the
  -- caller: the import pins the workspace, so the account has to match it.
  if p_account_id is not null and not exists (
    select 1 from public.trading_accounts a
     where a.id = p_account_id
       and a.workspace_id = v_import.workspace_id
       and a.archived_at is null
  ) then
    raise exception 'account does not belong to this workspace';
  end if;

  for v_item in select * from jsonb_array_elements(p_records)
  loop
    v_record_id := (v_item ->> 'recordId')::uuid;
    v_trade := v_item -> 'trade';

    -- The record must belong to this import (and thus this workspace).
    if not exists (
      select 1 from public.natural_language_import_records r
      where r.id = v_record_id
        and r.import_id = p_import_id
        and r.status = 'pending'
    ) then
      raise exception 'record % is not pending on this import', v_record_id;
    end if;

    insert into public.trades (
      workspace_id, created_by, account_id, trade_date, symbol, direction,
      outcome, net_pnl, gross_pnl, currency, notes,
      import_source, import_id
    ) values (
      v_import.workspace_id,
      (select auth.uid()),
      p_account_id,
      (v_trade ->> 'tradeDate')::date,
      (v_trade ->> 'symbol')::public.trade_symbol,
      (v_trade ->> 'direction')::public.trade_direction,
      (v_trade ->> 'outcome')::public.trade_outcome,
      (v_trade ->> 'netPnl')::numeric,
      (v_trade ->> 'netPnl')::numeric,
      coalesce(v_trade ->> 'currency', 'USD'),
      nullif(trim(coalesce(v_trade ->> 'notes', '')), ''),
      'nl_import',
      p_import_id
    )
    returning id into v_trade_id;

    v_setup_name := nullif(trim(coalesce(v_trade ->> 'setupName', '')), '');
    if v_setup_name is not null then
      insert into public.trade_setups (workspace_id, name)
      values (v_import.workspace_id, left(v_setup_name, 80))
      on conflict (workspace_id, name) do update set updated_at = now()
      returning id into v_setup_id;

      insert into public.trade_setup_links (trade_id, setup_id, is_primary)
      values (v_trade_id, v_setup_id, true);
    end if;

    update public.natural_language_import_records
       set status = 'confirmed', trade_id = v_trade_id
     where id = v_record_id;

    v_trade_ids := array_append(v_trade_ids, v_trade_id);
    v_confirmed := v_confirmed + 1;
  end loop;

  update public.natural_language_import_records
     set status = 'rejected'
   where import_id = p_import_id
     and status = 'pending';
  get diagnostics v_rejected = row_count;

  update public.natural_language_imports
     set status = case when v_rejected > 0
                       then 'partially_confirmed'::public.import_status
                       else 'confirmed'::public.import_status end,
         confirmed_at = now()
   where id = p_import_id;

  return jsonb_build_object(
    'tradeIds', to_jsonb(v_trade_ids),
    'confirmed', v_confirmed,
    'rejected', v_rejected
  );
end;
$$;

revoke execute on function public.confirm_nl_import(uuid, jsonb, uuid) from public, anon;
grant execute on function public.confirm_nl_import(uuid, jsonb, uuid) to authenticated;
