-- ============================================================
-- 0002: Trading core — accounts, strategies, setups, tags,
--       trades, daily journals, rules, attachments
-- ============================================================

-- ---------- Trading accounts ----------
create table public.trading_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  broker text,
  currency char(3) not null default 'USD',
  is_default boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index trading_accounts_workspace_idx on public.trading_accounts (workspace_id);
create trigger trading_accounts_updated_at
  before update on public.trading_accounts
  for each row execute function public.set_updated_at();

-- ---------- Strategies ----------
create table public.strategies (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  description text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, name)
);

create index strategies_workspace_idx on public.strategies (workspace_id);
create trigger strategies_updated_at
  before update on public.strategies
  for each row execute function public.set_updated_at();

-- ---------- Setups ----------
create table public.trade_setups (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  strategy_id uuid references public.strategies (id) on delete set null,
  name text not null,
  description text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, name)
);

create index trade_setups_workspace_idx on public.trade_setups (workspace_id);
create trigger trade_setups_updated_at
  before update on public.trade_setups
  for each row execute function public.set_updated_at();

-- ---------- Tags ----------
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  color text,
  created_at timestamptz not null default now(),
  unique (workspace_id, name)
);

create index tags_workspace_idx on public.tags (workspace_id);

-- ---------- Trades ----------
-- Money uses numeric, never floating point.
-- Sign convention: net_pnl > 0 profit, < 0 loss, = 0 breakeven.
create table public.trades (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid not null references auth.users (id),
  account_id uuid references public.trading_accounts (id) on delete set null,
  strategy_id uuid references public.strategies (id) on delete set null,

  trade_date date not null,
  entry_time timestamptz,
  exit_time timestamptz,

  symbol text not null default '',
  market text,
  direction public.trade_direction not null default 'not_applicable',
  outcome public.trade_outcome not null default 'manual_close',

  entry_price numeric(18, 8),
  exit_price numeric(18, 8),
  stop_price numeric(18, 8),
  target_price numeric(18, 8),
  position_size numeric(18, 8),

  gross_pnl numeric(14, 2),
  fees numeric(14, 2) not null default 0,
  net_pnl numeric(14, 2) not null default 0,
  currency char(3) not null default 'USD',

  risk_amount numeric(14, 2),
  -- Stored, not generated: risk data is optional and users may override.
  r_multiple numeric(10, 4),

  planned boolean,
  followed_rules boolean,
  rules_violated text[] not null default '{}',
  mistakes text[] not null default '{}',
  emotion_before text,
  emotion_during text,
  confidence smallint check (confidence between 1 and 5),

  notes text,
  external_trade_id text,
  import_source text,
  import_id uuid,

  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint exit_after_entry check (
    entry_time is null or exit_time is null or exit_time >= entry_time
  )
);

create index trades_workspace_date_idx on public.trades (workspace_id, trade_date desc);
create index trades_workspace_symbol_idx on public.trades (workspace_id, symbol);
create index trades_workspace_outcome_idx on public.trades (workspace_id, outcome);
create index trades_account_idx on public.trades (account_id);
create index trades_strategy_idx on public.trades (strategy_id);
create index trades_created_at_idx on public.trades (created_at desc);
create index trades_import_idx on public.trades (import_id) where import_id is not null;
create index trades_notes_fts_idx on public.trades
  using gin (to_tsvector('english', coalesce(notes, '')));

create trigger trades_updated_at
  before update on public.trades
  for each row execute function public.set_updated_at();

-- ---------- Trade <-> setup / tag links ----------
create table public.trade_setup_links (
  trade_id uuid not null references public.trades (id) on delete cascade,
  setup_id uuid not null references public.trade_setups (id) on delete cascade,
  is_primary boolean not null default false,
  primary key (trade_id, setup_id)
);
create index trade_setup_links_setup_idx on public.trade_setup_links (setup_id);

create table public.trade_tag_links (
  trade_id uuid not null references public.trades (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (trade_id, tag_id)
);
create index trade_tag_links_tag_idx on public.trade_tag_links (tag_id);

-- ---------- Attachments ----------
create table public.trade_attachments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  trade_id uuid not null references public.trades (id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  created_at timestamptz not null default now()
);
create index trade_attachments_trade_idx on public.trade_attachments (trade_id);

-- ---------- Daily journals ----------
create table public.daily_journals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid not null references auth.users (id),
  journal_date date not null,
  premarket_plan text,
  daily_bias text,
  market_conditions text,
  daily_goal text,
  eod_review text,
  lessons_learned text,
  emotional_state text,
  followed_rules boolean,
  daily_rating smallint check (daily_rating between 1 and 5),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, journal_date)
);

create index daily_journals_workspace_date_idx on public.daily_journals (workspace_id, journal_date desc);
create index daily_journals_fts_idx on public.daily_journals
  using gin (to_tsvector('english',
    coalesce(premarket_plan, '') || ' ' || coalesce(eod_review, '') || ' ' ||
    coalesce(lessons_learned, '') || ' ' || coalesce(market_conditions, '')));

create trigger daily_journals_updated_at
  before update on public.daily_journals
  for each row execute function public.set_updated_at();

create table public.daily_journal_attachments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  journal_id uuid not null references public.daily_journals (id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  created_at timestamptz not null default now()
);
create index daily_journal_attachments_journal_idx
  on public.daily_journal_attachments (journal_id);

-- ---------- Trading rules ----------
create table public.trade_rules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  strategy_id uuid references public.strategies (id) on delete set null,
  rule_text text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index trade_rules_workspace_idx on public.trade_rules (workspace_id);
create trigger trade_rules_updated_at
  before update on public.trade_rules
  for each row execute function public.set_updated_at();

create table public.trade_rule_evaluations (
  trade_id uuid not null references public.trades (id) on delete cascade,
  rule_id uuid not null references public.trade_rules (id) on delete cascade,
  followed boolean not null,
  note text,
  primary key (trade_id, rule_id)
);

-- ---------- RLS ----------
alter table public.trading_accounts enable row level security;
alter table public.strategies enable row level security;
alter table public.trade_setups enable row level security;
alter table public.tags enable row level security;
alter table public.trades enable row level security;
alter table public.trade_setup_links enable row level security;
alter table public.trade_tag_links enable row level security;
alter table public.trade_attachments enable row level security;
alter table public.daily_journals enable row level security;
alter table public.daily_journal_attachments enable row level security;
alter table public.trade_rules enable row level security;
alter table public.trade_rule_evaluations enable row level security;

-- Workspace-scoped tables share the same policy shape:
-- members can read, editors can write.
do $$
declare
  t text;
begin
  foreach t in array array[
    'trading_accounts', 'strategies', 'trade_setups', 'tags', 'trades',
    'trade_attachments', 'daily_journals', 'daily_journal_attachments', 'trade_rules'
  ]
  loop
    execute format(
      'create policy "%1$s: member read" on public.%1$s for select using (public.is_workspace_member(workspace_id));', t);
    execute format(
      'create policy "%1$s: editor insert" on public.%1$s for insert with check (public.is_workspace_editor(workspace_id));', t);
    execute format(
      'create policy "%1$s: editor update" on public.%1$s for update using (public.is_workspace_editor(workspace_id)) with check (public.is_workspace_editor(workspace_id));', t);
    execute format(
      'create policy "%1$s: editor delete" on public.%1$s for delete using (public.is_workspace_editor(workspace_id));', t);
  end loop;
end;
$$;

-- Link tables derive access from the parent trade.
create policy "trade_setup_links: via trade" on public.trade_setup_links
  for all
  using (exists (select 1 from public.trades tr
                 where tr.id = trade_id and public.is_workspace_member(tr.workspace_id)))
  with check (exists (select 1 from public.trades tr
                      where tr.id = trade_id and public.is_workspace_editor(tr.workspace_id)));

create policy "trade_tag_links: via trade" on public.trade_tag_links
  for all
  using (exists (select 1 from public.trades tr
                 where tr.id = trade_id and public.is_workspace_member(tr.workspace_id)))
  with check (exists (select 1 from public.trades tr
                      where tr.id = trade_id and public.is_workspace_editor(tr.workspace_id)));

create policy "trade_rule_evaluations: via trade" on public.trade_rule_evaluations
  for all
  using (exists (select 1 from public.trades tr
                 where tr.id = trade_id and public.is_workspace_member(tr.workspace_id)))
  with check (exists (select 1 from public.trades tr
                      where tr.id = trade_id and public.is_workspace_editor(tr.workspace_id)));
