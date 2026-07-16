-- ============================================================
-- 0001: Extensions, identity, workspaces, RLS foundation
-- ============================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------- Enums ----------
create type public.workspace_role as enum ('owner', 'admin', 'member', 'viewer');
create type public.trade_direction as enum ('long', 'short', 'not_applicable');
create type public.trade_outcome as enum (
  'take_profit', 'stop_loss', 'partial_profit', 'breakeven',
  'manual_close', 'open', 'cancelled'
);
create type public.week_start as enum ('monday', 'sunday', 'saturday');
create type public.ai_provider as enum ('openai', 'anthropic');
create type public.import_status as enum (
  'draft', 'parsed', 'reviewing', 'confirmed', 'partially_confirmed', 'discarded', 'failed'
);
create type public.knowledge_entry_type as enum (
  'strategy_overview', 'setup_definition', 'acronym', 'term', 'trading_rule',
  'checklist', 'market_condition', 'mistake_definition', 'example_trade', 'general_note'
);

-- ---------- updated_at helper ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Profiles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- User preferences ----------
create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  timezone text not null default 'UTC',
  default_currency char(3) not null default 'USD',
  week_starts_on public.week_start not null default 'monday',
  show_weekends boolean not null default true,
  date_format text not null default 'MMM d, yyyy',
  number_locale text not null default 'en-US',
  -- Whether journal note content may be included in AI provider requests.
  ai_include_notes boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- ---------- Workspaces ----------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My Journal',
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger workspaces_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.workspace_role not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index workspace_members_user_idx on public.workspace_members (user_id);

-- ---------- RLS helper functions ----------
-- SECURITY DEFINER so policies on other tables can consult membership
-- without recursive RLS evaluation.
create or replace function public.is_workspace_member(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_workspace_editor(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin', 'member')
  );
$$;

revoke execute on function public.is_workspace_member(uuid) from anon;
revoke execute on function public.is_workspace_editor(uuid) from anon;

-- ---------- Signup provisioning ----------
-- Creates profile, preferences, a private workspace, and membership
-- for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws_id uuid;
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));

  insert into public.user_preferences (user_id) values (new.id);

  insert into public.workspaces (name, owner_id)
  values ('My Journal', new.id)
  returning id into ws_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (ws_id, new.id, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;

create policy "profiles: own read" on public.profiles
  for select using ((select auth.uid()) = id);
create policy "profiles: own update" on public.profiles
  for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "preferences: own read" on public.user_preferences
  for select using ((select auth.uid()) = user_id);
create policy "preferences: own update" on public.user_preferences
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "workspaces: member read" on public.workspaces
  for select using (public.is_workspace_member(id));
create policy "workspaces: owner update" on public.workspaces
  for update using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

-- Membership rows are directly visible to the member themselves.
create policy "workspace_members: own read" on public.workspace_members
  for select using ((select auth.uid()) = user_id);
