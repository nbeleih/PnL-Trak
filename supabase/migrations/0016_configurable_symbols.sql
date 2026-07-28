-- ============================================================
-- 0016: User-configurable instrument list.
--
-- Two changes:
--
-- 1. trades.symbol stops being a closed enum. The app now ships a large
--    instrument catalog and each user picks their own subset, so pinning
--    the allowed set in the database would mean a migration per added
--    instrument. public.trade_symbol becomes a DOMAIN over text — the
--    name and every `::public.trade_symbol` cast keep working (notably
--    inside confirm_nl_import, which is left untouched), while the
--    allowed values now live in src/lib/trades/symbols.ts and are
--    enforced by zod on every write path.
--
-- 2. user_preferences.symbols holds each user's picks. The default is
--    the five instruments the app shipped with, so existing and brand-new
--    accounts both start on the previous list. An empty array is also
--    treated as "use the defaults" in app code.
-- ============================================================

-- ---------- 1. enum -> domain ----------

alter table public.trades
  alter column symbol type text using symbol::text;

drop type public.trade_symbol;

-- Bounds only. Membership in the catalog is an application concern; the
-- domain exists so existing casts and generated types keep resolving.
create domain public.trade_symbol as text
  check (value <> '' and length(value) <= 20);

alter table public.trades
  alter column symbol type public.trade_symbol using symbol::public.trade_symbol;

-- ---------- 2. per-user selection ----------

alter table public.user_preferences
  add column symbols text[] not null
    default '{NAS100,US30,XAUUSD,XAGUSD,USOIL}';

comment on column public.user_preferences.symbols is
  'Instruments offered in the symbol pickers. Empty falls back to the app defaults.';
