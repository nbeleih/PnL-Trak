-- ============================================================
-- 0006: trades.symbol text -> enum
--
-- Curated instrument list (futures, index CFDs, metals, FX, crypto).
-- Adding a value later is one statement:
--   alter type public.trade_symbol add value 'NEW';
-- (Postgres enums cannot drop values; archive unused ones in app code.)
-- ============================================================

create type public.trade_symbol as enum (
  -- Index futures
  'ES', 'NQ', 'YM', 'RTY',
  -- Index CFDs
  'US30', 'NAS100', 'SPX500',
  -- Commodity futures
  'GC', 'CL',
  -- Metals (spot)
  'XAUUSD', 'XAGUSD',
  -- Forex majors & crosses
  'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'NZDUSD', 'GBPJPY', 'EURJPY',
  -- Crypto
  'BTCUSD', 'ETHUSD'
);

alter table public.trades
  alter column symbol drop default,
  alter column symbol type public.trade_symbol using symbol::public.trade_symbol;
