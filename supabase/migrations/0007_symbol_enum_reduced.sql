-- ============================================================
-- 0007: Reduce trade_symbol enum to the five traded instruments:
--       NAS100, US30, XAUUSD, XAGUSD, USOIL
--
-- Postgres enums cannot drop values, so the type is recreated.
-- Existing demo/seed rows are remapped: NQ -> NAS100, ES -> US30,
-- EURUSD -> XAUUSD.
-- ============================================================

alter table public.trades
  alter column symbol type text using symbol::text;

drop type public.trade_symbol;

create type public.trade_symbol as enum (
  'NAS100', 'US30', 'XAUUSD', 'XAGUSD', 'USOIL'
);

update public.trades set symbol = case symbol
  when 'NQ' then 'NAS100'
  when 'ES' then 'US30'
  when 'EURUSD' then 'XAUUSD'
  else symbol
end;

alter table public.trades
  alter column symbol type public.trade_symbol using symbol::public.trade_symbol;
