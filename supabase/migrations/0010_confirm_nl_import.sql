-- ============================================================
-- 0010: Transactional confirmation for natural-language imports.
--
-- confirm_nl_import inserts every confirmed trade, links setups,
-- marks records, and updates the import — in ONE transaction: any
-- failure rolls back the whole batch (spec §6 item 13).
--
-- SECURITY INVOKER on purpose: all inserts/updates run as the calling
-- user, so RLS policies still apply to every row touched. The function
-- additionally pins the import to the caller's workspace explicitly.
-- ============================================================

create or replace function public.confirm_nl_import(
  p_import_id uuid,
  p_records jsonb -- [{ "recordId": uuid, "trade": { ...validated fields } }]
)
returns jsonb
language plpgsql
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
      workspace_id, created_by, trade_date, symbol, direction, outcome,
      net_pnl, gross_pnl, currency, notes,
      import_source, import_id
    ) values (
      v_import.workspace_id,
      (select auth.uid()),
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

revoke execute on function public.confirm_nl_import(uuid, jsonb) from public, anon;
grant execute on function public.confirm_nl_import(uuid, jsonb) to authenticated;
